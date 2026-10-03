const SERVER_API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8080/api/v1";

// ブラウザからは next.config.ts の rewrites を経由して同一オリジンで呼び出す
const CLIENT_API_BASE_PATH = "/api/v1";

function resolveBaseUrl(): string {
  return typeof window === "undefined"
    ? SERVER_API_BASE_URL
    : `${window.location.origin}${CLIENT_API_BASE_PATH}`;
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
};

// back-end API を呼び出すための共通 fetch（Server Component / Client Component 共通）
export async function apiFetch<T>(path: string, { query, ...init }: ApiFetchOptions = {}): Promise<T> {
  const url = new URL(`${resolveBaseUrl()}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.errorCode, body?.message ?? `API request failed: ${res.status} ${url.pathname}`);
  }
  return res.json() as Promise<T>;
}
