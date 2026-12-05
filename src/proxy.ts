import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ipFromViewerAddress } from "@/utils/clientIp";

// ブラウザからの /api/v1/* は next.config.ts の rewrites で back-end に転送される。転送する前に、次のヘッダーを整える
// （doc-repo/02-architecture/system-architecture.md）。
// - X-Origin-Verify: 本番では back-end の手前の ALB が確認する秘密ヘッダー
// - X-Client-IP: 利用者の IP アドレス（ログインの試行回数の制限などに使う）。CloudFront が付ける
//   CloudFront-Viewer-Address から取り出す。利用者が送った同名のヘッダーは、必ず上書き・削除する
const ORIGIN_VERIFY_HEADER_NAME = "X-Origin-Verify";
const CLIENT_IP_HEADER_NAME = "X-Client-IP";
const VIEWER_ADDRESS_HEADER_NAME = "CloudFront-Viewer-Address";

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);

  const clientIp = ipFromViewerAddress(request.headers.get(VIEWER_ADDRESS_HEADER_NAME));
  if (clientIp) {
    requestHeaders.set(CLIENT_IP_HEADER_NAME, clientIp);
  } else {
    // 手元の開発など CloudFront を通らないときは、IP アドレスは分からないものとして送らない
    requestHeaders.delete(CLIENT_IP_HEADER_NAME);
  }

  const originVerify = process.env.X_ORIGIN_VERIFY;
  if (originVerify) {
    requestHeaders.set(ORIGIN_VERIFY_HEADER_NAME, originVerify);
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: "/api/v1/:path*",
};
