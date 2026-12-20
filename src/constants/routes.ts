import type { ContentType } from "@/types/content";

// コンテンツ詳細のランキング（TOP100）セクションの id（「全ランキングを見る」などのスクロール先）
export const RANKING_SECTION_ID = "ranking";

// 専用のページを持つゲーム。詳細（/contents/<slug>）とプレイ（/play/<slug>）の代わりに、このパスを使う。
// 一覧のカード・お気に入り・サイトマップのリンクがここに向く。/contents/<slug> と /play/<slug> は next.config.ts で転送する
// （doc-repo/06-games/abyss/README.md「入口のページとゲームの画面の場所」。大作が2本目になったら contents の項目にする）
export const DEDICATED_PAGES: Readonly<Record<string, { detail: string; play: string }>> = {
  abyss: { detail: "/abyss", play: "/abyss/play" },
};

// 一覧画面のパス（種類ごと）
export const LIST_PATHS: Record<ContentType | "ALL", string> = {
  ALL: "/contents",
  GAME: "/games",
  TOOL: "/tools",
};

// 画面のパス（docs/screen-transition.md に対応）
export const ROUTES = {
  home: "/",
  // コンテンツ一覧（ゲーム/ツール共通）。ゲームは /games、ツールは /tools、省略すると両方の /contents。
  // 以前の /contents?type=GAME などは proxy.ts で転送する
  contents: (type?: ContentType) => LIST_PATHS[type ?? "ALL"],
  detail: (slug: string) => DEDICATED_PAGES[slug]?.detail ?? `/contents/${encodeURIComponent(slug)}`,
  ranking: (slug: string) => `/contents/${encodeURIComponent(slug)}#${RANKING_SECTION_ID}`,
  play: (slug: string) => DEDICATED_PAGES[slug]?.play ?? `/play/${encodeURIComponent(slug)}`,
  favorites: "/favorites",
  profile: "/profile",
  about: "/about",
  privacy: "/privacy",
  terms: "/terms",
  contact: "/contact",
  // 大きめの新作「深淵の墓標」（slug abyss）の入口のページとゲームの画面
  abyss: DEDICATED_PAGES.abyss.detail,
  abyssPlay: DEDICATED_PAGES.abyss.play,
} as const;

// ヘッダー・フッターを出さない全画面の画面（プレイ画面）のパスの先頭
export const FULLSCREEN_PATH_PREFIXES = ["/play/", "/abyss/play"];

// 検索フォームの送信先とクエリ名
export const SEARCH_ACTION = "/contents";
export const SEARCH_QUERY_NAME = "keyword";
