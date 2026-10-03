import { useQuery } from "@tanstack/react-query";
import { getRanking } from "@/services/ranking";
import { RANKING_SIZE } from "@/app/contents/[slug]/_constants/detail";

export function rankingQueryKey(slug: string) {
  return ["ranking", slug] as const;
}

// TOP100 セクションとサイドバーの TOP3 で同じキャッシュを共有する
export function useRanking(slug: string) {
  return useQuery({
    queryKey: rankingQueryKey(slug),
    queryFn: () => getRanking(slug, { size: RANKING_SIZE }),
    select: (data) => data.rankings,
  });
}
