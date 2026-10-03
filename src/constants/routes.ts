import type { ContentType } from "@/types/content";

// 画面のパス（docs/screen-transition.md に対応）
export const ROUTES = {
  home: "/",
  // コンテンツ一覧（ゲーム/ツール共通）。type を省略するとゲームとツールの両方
  contents: (type?: ContentType) => (type ? `/contents?type=${type}` : "/contents"),
  detail: (slug: string) => `/contents/${encodeURIComponent(slug)}`,
  play: (slug: string) => `/play/${encodeURIComponent(slug)}`,
  favorites: "/favorites",
  profile: "/profile",
} as const;

// 検索フォームの送信先とクエリ名
export const SEARCH_ACTION = "/contents";
export const SEARCH_QUERY_NAME = "keyword";
