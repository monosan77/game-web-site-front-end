import type { NextConfig } from "next";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8080/api/v1";

const nextConfig: NextConfig = {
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
