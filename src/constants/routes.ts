import type { ContentType } from "@/types/content";

// コンテンツ詳細のランキング（TOP100）セクションの id（「全ランキングを見る」などのスクロール先）
export const RANKING_SECTION_ID = "ranking";

// 画面のパス（docs/screen-transition.md に対応）
export const ROUTES = {
  home: "/",
  // コンテンツ一覧（ゲーム/ツール共通）。type を省略するとゲームとツールの両方
  contents: (type?: ContentType) => (type ? `/contents?type=${type}` : "/contents"),
  detail: (slug: string) => `/contents/${encodeURIComponent(slug)}`,
  ranking: (slug: string) => `/contents/${encodeURIComponent(slug)}#${RANKING_SECTION_ID}`,
  play: (slug: string) => `/play/${encodeURIComponent(slug)}`,
  favorites: "/favorites",
  profile: "/profile",
  privacy: "/privacy",
  terms: "/terms",
  contact: "/contact",
  // 大きめの新作「深淵の墓標」の入口のページとゲームの画面（パスは仮。正式な slug が決まったら合わせる）
  abyss: "/abyss",
  abyssPlay: "/abyss/play",
} as const;

// ヘッダー・フッターを出さない全画面の画面（プレイ画面）のパスの先頭
export const FULLSCREEN_PATH_PREFIXES = ["/play/", "/abyss/play"];

// 検索フォームの送信先とクエリ名
export const SEARCH_ACTION = "/contents";
export const SEARCH_QUERY_NAME = "keyword";
