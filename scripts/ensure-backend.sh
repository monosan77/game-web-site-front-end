#!/bin/sh
# back-end（../back-end の docker compose）が動いていなければ起動し、API が応答するまで待つ。
# ビルド（トップページなどの生成）と E2E テストは back-end を呼ぶため、その前に実行する。
set -eu

HEALTH_URL="http://localhost:8080/actuator/health"
BACKEND_DIR="$(dirname "$0")/../../back-end"

if curl -sf "$HEALTH_URL" > /dev/null; then
  exit 0
fi

if [ ! -d "$BACKEND_DIR" ]; then
  echo "back-end のリポジトリが見つかりません: $BACKEND_DIR" >&2
  exit 1
fi

echo "back-end を起動します（初回は Gradle のビルドで数分かかります）"
make -C "$BACKEND_DIR" up

# 最大 5 分待つ
i=0
until curl -sf "$HEALTH_URL" > /dev/null; do
  i=$((i + 1))
  if [ "$i" -ge 150 ]; then
    echo "back-end が起動しませんでした（make -C ../back-end logs で確認してください）" >&2
    exit 1
  fi
  sleep 2
done
echo "back-end が起動しました"
