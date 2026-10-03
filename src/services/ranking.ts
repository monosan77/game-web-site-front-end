import { apiFetch } from "@/lib/api-client";
import type { RankingListParams, RankingListResponse } from "@/types/ranking";

// 更新頻度が高いため Client Component（TanStack Query）から呼び出す
export function getRanking(
  slug: string,
  params: RankingListParams = {},
): Promise<RankingListResponse> {
  return apiFetch<RankingListResponse>(
    `/contents/${encodeURIComponent(slug)}/ranking`,
    { query: params },
  );
}
