import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ipFromViewerAddress } from "@/utils/clientIp";
import { ROUTES } from "@/constants/routes";

// ブラウザからの /api/v1/* は next.config.ts の rewrites で back-end に転送される。転送する前に、次のヘッダーを整える
// （doc-repo/02-architecture/system-architecture.md）。
// - X-Origin-Verify: 本番では back-end の手前の ALB が確認する秘密ヘッダー
// - X-Client-IP: 利用者の IP アドレス（ログインの試行回数の制限などに使う）。CloudFront が付ける
//   CloudFront-Viewer-Address から取り出す。利用者が送った同名のヘッダーは、必ず上書き・削除する
const ORIGIN_VERIFY_HEADER_NAME = "X-Origin-Verify";
const CLIENT_IP_HEADER_NAME = "X-Client-IP";
const VIEWER_ADDRESS_HEADER_NAME = "CloudFront-Viewer-Address";

const ME_PATH = "/api/v1/me";
// back-end が発行するトークンの Cookie（back-end の AuthCookies と合わせる）
const TOKEN_COOKIE_NAMES = ["accessToken", "refreshToken"];

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === ROUTES.contents()) {
    return redirectOldListUrl(request);
  }
  if (isGuestMeRequest(request)) {
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }
  return forwardToBackEnd(request);
}

// ログインしていない人の「ログインユーザーの取得」か。どのページでも最初に呼ぶため、back-end に送ると、
// ログインしていない人の全員が毎回 401 を2つ（/me とトークンの再発行）受け取ることになる。
// トークンの Cookie は HttpOnly でブラウザの JavaScript からは有無が分からないため、ここで見分けて 204（中身なし）を返す
function isGuestMeRequest(request: NextRequest): boolean {
  return (
    request.method === "GET" &&
    request.nextUrl.pathname === ME_PATH &&
    !TOKEN_COOKIE_NAMES.some((name) => request.cookies.has(name))
  );
}

// 以前の一覧の URL（/contents?type=GAME・/contents?type=TOOL）を、種類ごとのパス（/games・/tools）へ恒久的に転送する。
// 検索エンジンに登録された URL や外部のリンクから来た人のため。next.config.ts の redirects では転送先に type が残るため、ここで消す
function redirectOldListUrl(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type");
  if (type !== "GAME" && type !== "TOOL") {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = ROUTES.contents(type);
  url.searchParams.delete("type");
  return NextResponse.redirect(url, 308);
}

function forwardToBackEnd(request: NextRequest) {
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
  matcher: ["/api/v1/:path*", "/contents"],
};
