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
  // 中身（説明・遊び方・よくある質問など）を変えた日時。プレイ回数などでは変わらない（サイトマップの更新日に使う）
  updatedAt: string;
};

export type Tag = {
  id: string;
  name: string;
  slug: string;
};

// よくある質問の1問（答えは改行を含むプレーンテキスト）
export type FaqItem = {
  question: string;
  answer: string;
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
  // よくある質問（ないときは空配列）
  faq: FaqItem[];
  playCount: number;
  favoriteCount: number;
  createdAt: string;
  // 公開した日時。null なら下書き（一覧・検索に出さず、URL を直接開いたときだけ見られる）
  publishedAt: string | null;
  updatedAt: string;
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
