import type { NextConfig } from "next";

// rewrites の転送先はビルド時に確定する（next.config.ts はビルド時に読み込まれる）。
// 本番の Docker イメージでは --build-arg API_BASE_URL で渡す
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8080/api/v1";

const nextConfig: NextConfig = {
  // 本番は Docker（ECS）で動かすため、必要なファイルだけを .next/standalone にまとめる
  output: "standalone",
  // 開発サーバーは、localhost 以外のドメインからの開発用ファイルの読み込みを止める。
  // アクセス解析の E2E（e2e/analytics.spec.ts）は pikopla.com として開くため、許可する（開発サーバーでだけ効く）
  allowedDevOrigins: ["pikopla.com"],
  images: {
    // 開発中は画像の最適化（とそのキャッシュ）をせず元の画像を表示し、画像を差し替えたらすぐ反映されるようにする
    unoptimized: process.env.NODE_ENV === "development",
    // 縮小した画像のキャッシュ期間（ブラウザ・CloudFront・サーバー）。既定の4時間から30日に延ばす。
    // サムネイルを差し替えるときはファイル名を変える決まり（create-game スキル）のため、古い画像が残ることはない
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // 専用のページを持つゲーム（src/constants/routes.ts の DEDICATED_PAGES）は、詳細とプレイのパスを専用のページへ恒久的に転送する。
  // 中身が同じページを2つ作らず、検索には入口のページだけを載せるため
  async redirects() {
    return [
      { source: "/contents/abyss", destination: "/abyss", permanent: true },
      { source: "/play/abyss", destination: "/abyss/play", permanent: true },
    ];
  },
  // ブラウザからの API 呼び出しを同一オリジンの /api/v1 で受け、back-end にプロキシする
  // （doc-repo/02-architecture/system-architecture.md 参照）
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_BASE_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
