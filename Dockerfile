# 本番用イメージ（ECS で動かす）。
# トップページなど ISR のページはビルド時にも生成されるため、ビルド時に back-end を呼び出せる必要がある。
#
#   docker build \
#     --build-arg API_BASE_URL=https://api.playhub-jp.com/api/v1 \
#     --secret id=x_origin_verify,env=X_ORIGIN_VERIFY \
#     -t <ECR>:<tag> .

# --- 依存関係のインストール ---
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- ビルド ---
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# rewrites の転送先はビルド時に確定する
ARG API_BASE_URL
ENV API_BASE_URL=${API_BASE_URL}
ENV NEXT_TELEMETRY_DISABLED=1

# 秘密ヘッダーの値は BuildKit の secret で渡し、イメージのレイヤーには残さない
RUN --mount=type=secret,id=x_origin_verify,env=X_ORIGIN_VERIFY npm run build

# --- 実行 ---
FROM node:24-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# ベースイメージが作られたあとに出た OS パッケージの修正を取り込む。
# 実行には node しか使わないため、npm・corepack（とそれが含むライブラリの脆弱性）は消す
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

# root 以外のユーザーで動かす
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
