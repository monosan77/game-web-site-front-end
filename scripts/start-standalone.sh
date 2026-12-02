#!/bin/sh
# ビルド済み（npm run build）のアプリを、本番の Docker イメージ（Dockerfile）と同じ形で起動する。
# CI の E2E テストで使う。standalone には public と .next/static が含まれないため、Dockerfile と同じくコピーする。
set -eu
cd "$(dirname "$0")/.."

cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
PORT="${PORT:-3000}" HOSTNAME="${HOSTNAME:-localhost}" exec node .next/standalone/server.js
