import type { Pagination } from "@/types/content";

// GET /contents/{slug}/ranking のレスポンス型（doc-repo/03-api/api-design.md に準拠）

export type RankingEntry = {
  rank: number;
  score: number;
  nickname: string;
  iconUrl: string | null;
  // ログインせずに名前を入れて登録した人（ゲスト）か
  isGuest: boolean;
};

export type RankingListResponse = {
  rankings: RankingEntry[];
  pagination: Pagination;
};

export type RankingListParams = {
  page?: number;
  size?: number;
};

// POST /contents/{slug}/scores・guest-scores のレスポンス型。rank は登録後のベストスコアでの順位。
// ランキングに載っていない（0点しか出していない）ときは null
export type ScoreSubmitResponse = {
  rank: number | null;
};

// POST /contents/{slug}/guest-scores のリクエスト。guestId はこのブラウザで作って保存した UUID
export type GuestScoreSubmitRequest = {
  score: number;
  guestId: string;
  nickname: string;
};
