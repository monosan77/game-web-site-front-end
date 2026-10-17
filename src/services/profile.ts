import { apiFetch } from "@/lib/api-client";
import type { Profile, ProfileUpdateRequest } from "@/types/profile";

// ログインユーザー個人のデータのため Client Component（TanStack Query）から呼び出す

export function getProfile(): Promise<Profile> {
  return apiFetch<Profile>("/profile");
}

export function updateProfile(request: ProfileUpdateRequest): Promise<void> {
  return apiFetch<void>("/profile", { method: "PUT", json: request });
}
