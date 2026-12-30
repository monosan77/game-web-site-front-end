import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { getMe } from "@/services/auth";

export const ME_QUERY_KEY = ["me"] as const;

// ログインユーザー。未ログイン（204。トークンの期限が切れていれば 401）の場合は null
export function useMe() {
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        return await getMe();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
  });
}
