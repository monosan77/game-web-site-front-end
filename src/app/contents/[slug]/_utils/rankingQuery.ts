import { queryOptions } from "@tanstack/react-query";
import { getRanking } from "@/services/ranking";
import { RANKING_SIZE } from "@/app/contents/[slug]/_constants/detail";

// ランキング（TOP100）の取得。画面（useRanking）と、サーバーでの先読み（page.tsx）で同じキー・同じ取得にする
export function rankingQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["ranking", slug] as const,
    queryFn: () => getRanking(slug, { size: RANKING_SIZE }),
  });
}
