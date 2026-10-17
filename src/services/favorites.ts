import { apiFetch } from "@/lib/api-client";
import type { FavoriteListParams, FavoriteListResponse } from "@/types/favorite";

// ログインユーザー個人のデータのため Client Component（TanStack Query）から呼び出す

export function getFavorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  return apiFetch<FavoriteListResponse>("/favorites", { query: params });
}

export function addFavorite(contentId: string): Promise<void> {
  return apiFetch<void>("/favorites", { method: "POST", json: { contentId } });
}

export function removeFavorite(contentId: string): Promise<void> {
  return apiFetch<void>(`/favorites/${encodeURIComponent(contentId)}`, { method: "DELETE" });
}
