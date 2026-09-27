// GET /contents のレスポンス型（doc-repo/03-api/api-design.md に準拠）

export type ContentType = "GAME" | "TOOL";

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type ContentSummary = {
  id: string;
  slug: string;
  type: ContentType;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  category: Category;
  playCount: number;
  favoriteCount: number;
  recommended: boolean;
  createdAt: string;
};

export type Pagination = {
  page: number;
  size: number;
  totalCount: number;
  totalPages: number;
};

export type ContentListResponse = {
  contents: ContentSummary[];
  pagination: Pagination;
};

export type ContentSort = "latest" | "popular" | "title";

export type ContentListParams = {
  page?: number;
  size?: number;
  type?: ContentType;
  category?: string;
  keyword?: string;
  sort?: ContentSort;
  recommend?: boolean;
};
