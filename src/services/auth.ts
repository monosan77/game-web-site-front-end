import { apiFetch } from "@/lib/api-client";
import type { AuthResponse, LoginRequest, Me, RegisterRequest } from "@/types/auth";

// トークンは back-end が HttpOnly Cookie で発行するため、Client Component（TanStack Query）から呼び出す

// ログインしていない場合は null（トークンの Cookie がなければ proxy.ts が 204 を返す）
export async function getMe(): Promise<Me | null> {
  return (await apiFetch<Me | undefined>("/me")) ?? null;
}

export function login(request: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", { method: "POST", json: request });
}

export function register(request: RegisterRequest): Promise<void> {
  return apiFetch<void>("/auth/register", { method: "POST", json: request });
}

export function logout(): Promise<void> {
  return apiFetch<void>("/auth/logout", { method: "POST" });
}

// 退会。アカウントとデータをすべて削除する（元に戻せない）
export function deleteAccount(): Promise<void> {
  return apiFetch<void>("/me", { method: "DELETE" });
}

// Googleログインは fetch ではなく画面遷移で開始する。完了後は redirectPath の画面に戻る
export function getGoogleLoginUrl(redirectPath: string): string {
  return `/api/v1/oauth2/authorization/google?redirect=${encodeURIComponent(redirectPath)}`;
}
