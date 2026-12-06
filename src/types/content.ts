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
  // 公開した日時（新着・NEW バッジに使う）。一覧では必ず入る。プロフィールのお気に入りなどでは、下書きなら null
  publishedAt: string | null;
};

export type Tag = {
  id: string;
  name: string;
  slug: string;
};

// GET /contents/{slug} のレスポンス型
export type ContentDetail = {
  id: string;
  slug: string;
  type: ContentType;
  title: string;
  description: string | null;
  // 遊び方・操作方法（改行を含むプレーンテキスト）
  howToPlay: string | null;
  thumbnailUrl: string | null;
  category: Category;
  tags: Tag[];
  playCount: number;
  favoriteCount: number;
  createdAt: string;
  // 公開した日時。null なら下書き（一覧・検索に出さず、URL を直接開いたときだけ見られる）
  publishedAt: string | null;
  // 以下はログイン時のみ実値（未ログイン時は false / null）
  isFavorite: boolean;
  myBestScore: number | null;
  myRank: number | null;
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
