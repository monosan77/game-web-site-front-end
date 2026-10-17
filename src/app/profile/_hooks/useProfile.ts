import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ME_QUERY_KEY } from "@/hooks/useMe";
import { getProfile, updateProfile } from "@/services/profile";
import type { ProfileUpdateRequest } from "@/types/profile";

export const PROFILE_QUERY_KEY = ["profile"] as const;

// 未ログイン時は呼び出さない（enabled=false）
export function useProfile(enabled: boolean) {
  return useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: getProfile,
    enabled,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ProfileUpdateRequest) => updateProfile(request),
    // ヘッダー等で使う /me のニックネームも更新されるため両方再取得する
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
      ]),
  });
}
