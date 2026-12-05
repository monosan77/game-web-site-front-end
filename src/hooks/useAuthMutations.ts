import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ME_QUERY_KEY } from "@/hooks/useMe";
import { deleteAccount, login, logout, register } from "@/services/auth";
import type { LoginRequest, RegisterRequest } from "@/types/auth";

// ログイン状態が変わるとお気に入り・ベストスコアなど個人依存のデータも変わるため、全クエリを再取得する

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: LoginRequest) => login(request),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

// 新規登録APIはトークンを発行しないため、登録後に同じ認証情報でログインする
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: RegisterRequest) => {
      await register(request);
      await login({ email: request.email, password: request.password });
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

// 退会したあとは、ログアウトと同じくログインしていない状態にする
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.setQueryData(ME_QUERY_KEY, null);
      return queryClient.invalidateQueries();
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(ME_QUERY_KEY, null);
      return queryClient.invalidateQueries();
    },
  });
}
