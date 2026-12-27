import { Gamepad2, Library, Wrench, type LucideIcon } from "lucide-react";
import type { ContentSort, ContentType } from "@/types/content";

// 1ページあたりの表示件数（5列 × 4行）
export const LIST_PAGE_SIZE = 20;

export const DEFAULT_SORT: ContentSort = "latest";

// 検索欄の入力が止まってから自動で検索するまでの待ち時間（ミリ秒）
export const SEARCH_DEBOUNCE_MS = 400;

export const SORT_OPTIONS: { value: ContentSort; label: string }[] = [
  { value: "latest", label: "新着順" },
  { value: "popular", label: "人気順" },
  { value: "title", label: "名前順" },
];

// 種類のタブ（type: undefined は「すべて」）
export const TYPE_TABS: { type?: ContentType; label: string; icon: LucideIcon }[] = [
  { type: undefined, label: "すべて", icon: Library },
  { type: "GAME", label: "ゲーム", icon: Gamepad2 },
  { type: "TOOL", label: "ツール", icon: Wrench },
];

// 種類ごとの見出し・件数表示の名詞
export const LIST_TEXT: Record<ContentType | "ALL", { title: string; noun: string }> = {
  ALL: { title: "コンテンツ一覧", noun: "コンテンツ" },
  GAME: { title: "ゲーム一覧", noun: "ゲーム" },
  TOOL: { title: "ツール一覧", noun: "ツール" },
};

// 検索結果に出るタイトル（画面の見出しは LIST_TEXT の title）
export const LIST_SEO_TITLE: Record<ContentType | "ALL", string> = {
  ALL: "無料ブラウザゲーム・便利ツール一覧｜登録なし",
  GAME: "無料ブラウザゲーム一覧｜登録なしですぐ遊べる",
  TOOL: "無料オンラインツール一覧｜登録なしですぐ使える",
};

// 検索結果に出る説明文（meta description）
export const LIST_DESCRIPTION: Record<ContentType | "ALL", string> = {
  ALL: "ピコプラで遊べる無料のブラウザゲームと便利ツールの一覧。登録なしで、PC・スマホからすぐに使えます。",
  GAME: "2048・スネーク・マインスイーパーなど、無料で遊べるブラウザゲームの一覧。登録なしで、PC・スマホからすぐに遊べます。ランキングにも参加できます。",
  TOOL: "ルーレット・割り勘計算・文字数カウンターなど、無料で使える便利ツールの一覧。登録なしで、PC・スマホからすぐに使えます。",
};
