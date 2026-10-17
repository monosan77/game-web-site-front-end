import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FAVORITES_QUERY_KEY } from "@/hooks/useFavorites";
import { getFavorites } from "@/services/favorites";
import { FAVORITES_PAGE_SIZE } from "@/app/favorites/_constants/favorites";

// 未ログイン時は呼び出さない（enabled=false）。ページ切替中は前のページを表示したままにする
export function useFavoriteList(page: number, enabled: boolean) {
  return useQuery({
    queryKey: [...FAVORITES_QUERY_KEY, "list", page],
    queryFn: () => getFavorites({ page, size: FAVORITES_PAGE_SIZE }),
    enabled,
    placeholderData: keepPreviousData,
  });
}
