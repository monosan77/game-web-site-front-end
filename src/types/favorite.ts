import type { ContentType, Pagination } from "@/types/content";

// GET /favorites のレスポンス型（doc-repo/03-api/api-design.md「Favorite API」に準拠）

export type Favorite = {
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  type: ContentType;
};

export type FavoriteListResponse = {
  favorites: Favorite[];
  pagination: Pagination;
};

export type FavoriteListParams = {
  page?: number;
  size?: number;
};
