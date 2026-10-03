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
