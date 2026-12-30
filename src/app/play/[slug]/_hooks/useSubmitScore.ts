import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitScore } from "@/services/ranking";
import { myRecordQueryKey, type MyRecord } from "@/hooks/useBestScore";

// スコア登録で変わるデータのクエリ。ランキングは app/contents/[slug]/_utils/rankingQuery.ts の queryKey、
// プロフィール（最近遊んだゲーム・マイランキング）は app/profile/_hooks/useProfile.ts の PROFILE_QUERY_KEY と同じ値
const rankingQueryKey = (slug: string) => ["ranking", slug] as const;
const PROFILE_QUERY_KEY = ["profile"] as const;

export function useSubmitScore(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (score: number) => submitScore(slug, score),
    onSuccess: ({ rank }, score) => {
      // 取り直しが終わる前に次のゲームが終わっても、今回の記録と比べられるように先に反映する（0点は記録に残らない）
      if (score > 0) {
        queryClient.setQueryData<MyRecord>(
          myRecordQueryKey(slug),
          (prev) => prev && { bestScore: Math.max(prev.bestScore ?? 0, score), rank },
        );
      }
      void queryClient.invalidateQueries({ queryKey: myRecordQueryKey(slug) });
      void queryClient.invalidateQueries({ queryKey: rankingQueryKey(slug) });
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    },
  });
}
