import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// ブラウザからの /api/v1/* は next.config.ts の rewrites で back-end に転送される。
// 本番では back-end の手前の ALB が秘密ヘッダーを確認するため、転送するリクエストに付ける
// （doc-repo/02-architecture/system-architecture.md）
const ORIGIN_VERIFY_HEADER_NAME = "X-Origin-Verify";

export function proxy(request: NextRequest) {
  const originVerify = process.env.X_ORIGIN_VERIFY;
  if (!originVerify) {
    return NextResponse.next();
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(ORIGIN_VERIFY_HEADER_NAME, originVerify);
  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: "/api/v1/:path*",
};
