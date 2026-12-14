import { useQuery } from "@tanstack/react-query";
import { rankingQueryOptions } from "@/app/contents/[slug]/_utils/rankingQuery";

// TOP100 セクションとサイドバーの TOP3 で同じキャッシュを共有する。
// 最初の表示では、詳細画面のサーバーで先読みしたもの（page.tsx の HydrationBoundary）を使い、古ければ取り直す
export function useRanking(slug: string) {
  return useQuery({
    ...rankingQueryOptions(slug),
    select: (data) => data.rankings,
  });
}
