const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8080/api/v1";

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

// Server Component から back-end API を呼び出すための共通 fetch
export async function apiFetch<T>(path: string, { query, ...init }: ApiFetchOptions = {}): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`);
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
