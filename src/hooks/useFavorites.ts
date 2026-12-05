import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";
import { addFavorite, getFavorites, removeFavorite } from "@/services/favorites";
import { trackEvent } from "@/lib/analytics";

// お気に入り関連のクエリ（一覧画面のページごとのキャッシュも含む）は ["favorites", ...] にまとめ、登録/解除後に一括で再取得する
export const FAVORITES_QUERY_KEY = ["favorites"] as const;
const FAVORITE_IDS_QUERY_KEY = [...FAVORITES_QUERY_KEY, "ids"] as const;

// プロフィールの favoriteGames もお気に入りの登録/解除で変わる（app/profile/_hooks/useProfile.ts の PROFILE_QUERY_KEY）
const PROFILE_QUERY_KEY = ["profile"] as const;

// カード・詳細画面のボタンの状態判定用に、お気に入りの全件を1回で取得する
const FAVORITE_IDS_FETCH_SIZE = 1000;

// ログインユーザーのお気に入りのコンテンツID。未ログイン時は取得しない（data は undefined）
export function useFavoriteIds() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: FAVORITE_IDS_QUERY_KEY,
    queryFn: async () => {
      const { favorites } = await getFavorites({ size: FAVORITE_IDS_FETCH_SIZE });
      return new Set(favorites.map((favorite) => favorite.id));
    },
    enabled: Boolean(me),
  });
}

// 既に目的の状態になっている（別タブで操作済み等）場合のエラーは成功とみなす
function isAlreadyApplied(error: unknown, favorite: boolean): boolean {
  return error instanceof ApiError && error.status === (favorite ? 409 : 404);
}

// お気に入りの登録/解除。通信中はボタンにスピナーを出し、成功してから表示を切り替える（失敗時は元の表示のまま）
export function useToggleFavorite(contentId: string) {
  const queryClient = useQueryClient();
  const { data: me, isPending: mePending } = useMe();
  const { open } = useLoginModal();
  const { data: favoriteIds, isPending: idsPending } = useFavoriteIds();
  const isFavorite = favoriteIds?.has(contentId) ?? false;
  // ログイン状態・お気に入りIDの取得中は登録済みかどうか分からない（未ログインなら ID は取得しないので待たない）
  const isLoading = mePending || (Boolean(me) && idsPending);

  const mutation = useMutation({
    mutationFn: async (favorite: boolean) => {
      try {
        await (favorite ? addFavorite(contentId) : removeFavorite(contentId));
      } catch (error) {
        if (!isAlreadyApplied(error, favorite)) {
          throw error;
        }
      }
    },
    // スピナーが消えた瞬間に新しい表示になるよう、再取得を待たずに ID のキャッシュを更新する
    onSuccess: (_data, favorite) => {
      if (favorite) {
        trackEvent("add_favorite", { content_id: contentId });
      }
      queryClient.setQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY, (previous) => {
        const next = new Set(previous);
        if (favorite) {
          next.add(contentId);
        } else {
          next.delete(contentId);
        }
        return next;
      });
    },
    onError: (error) => console.error(error),
    // 一覧・プロフィールの再取得は待たない（待つとその間スピナーが出続ける）
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: FAVORITES_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    },
  });

  // 未ログインの場合はログインモーダルを開く（ログイン後は同じ画面のまま。docs/screen-transition.md）
  const toggle = () => {
    if (!me) {
      open();
      return;
    }
    mutation.mutate(!isFavorite);
  };

  return { isFavorite, toggle, isLoading, isPending: mutation.isPending };
}
