const SERVER_API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8080/api/v1";

// 本番では back-end の手前の ALB が秘密ヘッダーを確認する（doc-repo/02-architecture/system-architecture.md）。
// Next.js サーバーからの呼び出しにだけ付ける（ブラウザからの呼び出しは proxy.ts で付ける）
const ORIGIN_VERIFY_HEADER_NAME = "X-Origin-Verify";

// ブラウザからは next.config.ts の rewrites を経由して同一オリジンで呼び出す
const CLIENT_API_BASE_PATH = "/api/v1";

// CSRF対策（doc-repo/02-architecture/auth.md）: back-end が発行する XSRF-TOKEN Cookie をヘッダーで送り返す
const CSRF_COOKIE_NAME = "XSRF-TOKEN";
const CSRF_HEADER_NAME = "X-XSRF-TOKEN";
const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

// Access Token 期限切れ時に再発行を試みない（再発行・ログイン自体の）パス
const AUTH_PATH_PREFIX = "/auth/";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function resolveBaseUrl(): string {
  return isBrowser() ? `${window.location.origin}${CLIENT_API_BASE_PATH}` : SERVER_API_BASE_URL;
}

type QueryValue = string | number | boolean | undefined;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly errorCode: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiFetchOptions = RequestInit & {
  query?: Record<string, QueryValue>;
  // JSON ボディ（Content-Type も設定する）
  json?: unknown;
};

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : undefined;
}

// 中身を使わない応答も最後まで読む。読まないと、ブラウザの中で通信が終わらないまま残る
async function discardBody(res: Response): Promise<void> {
  await res.arrayBuffer().catch(() => undefined);
}

// XSRF-TOKEN Cookie をまだ持っていないときに、発行してもらうために呼ぶ GET（ログインしていなくても使えるもの）。
// /me は、ログインしていない人には back-end まで届かない（proxy.ts）ため使えない
const CSRF_ISSUE_PATH = "/categories";

// 同時に複数のリクエストが必要としても、取得は1回にまとめる（別々に取ると、Cookie とヘッダーの値がずれる）
let csrfIssuePromise: Promise<void> | null = null;

// XSRF-TOKEN Cookie は back-end へのリクエストごとに発行される。まだ一度も通信していない場合は GET で取得する
async function getCsrfToken(): Promise<string | undefined> {
  const token = readCookie(CSRF_COOKIE_NAME);
  if (token) {
    return token;
  }
  csrfIssuePromise ??= fetch(`${resolveBaseUrl()}${CSRF_ISSUE_PATH}`)
    .then(discardBody)
    .catch(() => undefined)
    .finally(() => {
      csrfIssuePromise = null;
    });
  await csrfIssuePromise;
  return readCookie(CSRF_COOKIE_NAME);
}

// 同時に複数のリクエストが 401 になっても再発行は1回にまとめる
let refreshPromise: Promise<boolean> | null = null;

function refreshAccessToken(): Promise<boolean> {
  refreshPromise ??= (async () => {
    const headers = new Headers();
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
    const res = await fetch(`${resolveBaseUrl()}/auth/refresh`, { method: "POST", headers });
    await discardBody(res);
    return res.ok;
  })()
    .catch(() => false)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

async function request(path: string, { query, json, ...init }: ApiFetchOptions): Promise<Response> {
  const url = new URL(`${resolveBaseUrl()}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers = new Headers(init.headers);
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  const originVerify = isBrowser() ? undefined : process.env.X_ORIGIN_VERIFY;
  if (originVerify) {
    headers.set(ORIGIN_VERIFY_HEADER_NAME, originVerify);
  }
  const method = (init.method ?? "GET").toUpperCase();
  if (isBrowser() && !SAFE_METHODS.includes(method)) {
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }

  return fetch(url, {
    ...init,
    headers,
    body: json !== undefined ? JSON.stringify(json) : init.body,
  });
}

// back-end API を呼び出すための共通 fetch（Server Component / Client Component 共通）
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  let res = await request(path, options);

  // ブラウザでは Access Token（15分）の期限切れ時に Refresh Token で再発行し、1回だけ再試行する
  if (res.status === 401 && isBrowser() && !path.startsWith(AUTH_PATH_PREFIX) && (await refreshAccessToken())) {
    res = await request(path, options);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.errorCode, body?.message ?? `API request failed: ${res.status} ${path}`);
  }

  // 201 Created / 204 No Content などボディのないレスポンス
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
