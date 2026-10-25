import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitScore } from "@/services/ranking";
import { myBestScoreQueryKey } from "@/app/play/[slug]/_hooks/useBestScore";

// スコア登録で変わるデータのクエリ。ランキングは app/contents/[slug]/_hooks/useRanking.ts の rankingQueryKey、
// プロフィール（最近遊んだゲーム・マイランキング）は app/profile/_hooks/useProfile.ts の PROFILE_QUERY_KEY と同じ値
const rankingQueryKey = (slug: string) => ["ranking", slug] as const;
const PROFILE_QUERY_KEY = ["profile"] as const;

export function useSubmitScore(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (score: number) => submitScore(slug, score),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myBestScoreQueryKey(slug) });
      void queryClient.invalidateQueries({ queryKey: rankingQueryKey(slug) });
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    },
  });
}
