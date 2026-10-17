import type { ContentSummary } from "@/types/content";

// GET /profile のレスポンス型（doc-repo/03-api/api-design.md「Profile API」に準拠）

export type MyRanking = {
  content: ContentSummary;
  bestScore: number;
  rank: number;
};

export type Profile = {
  id: string;
  nickname: string;
  iconUrl: string | null;
  bio: string | null;
  // 名前は Games だがツールも含む
  favoriteGames: ContentSummary[];
  recentlyPlayedGames: ContentSummary[];
  myRankings: MyRanking[];
};

// PUT /profile
export type ProfileUpdateRequest = {
  nickname: string;
  bio: string | null;
};
