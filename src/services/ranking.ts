import { apiFetch } from "@/lib/api-client";
import type {
  GuestScoreSubmitRequest,
  RankingListParams,
  RankingListResponse,
  ScoreSubmitResponse,
} from "@/types/ranking";

// 更新頻度が高いため Client Component（TanStack Query）から呼び出す
export function getRanking(slug: string, params: RankingListParams = {}): Promise<RankingListResponse> {
  return apiFetch<RankingListResponse>(`/contents/${encodeURIComponent(slug)}/ranking`, { query: params });
}

// ログイン必須。スコアと同時にプレイ履歴も記録される
export function submitScore(slug: string, score: number): Promise<ScoreSubmitResponse> {
  return apiFetch<ScoreSubmitResponse>(`/contents/${encodeURIComponent(slug)}/scores`, {
    method: "POST",
    json: { score },
  });
}

// ログイン不要。名前を入れてゲストとして登録する（プレイ履歴には記録しない）
export function submitGuestScore(slug: string, request: GuestScoreSubmitRequest): Promise<ScoreSubmitResponse> {
  return apiFetch<ScoreSubmitResponse>(`/contents/${encodeURIComponent(slug)}/guest-scores`, {
    method: "POST",
    json: request,
  });
}
