import type { ContentType } from "@/types/content";

// ランキングの取得件数（TOP100）
export const RANKING_SIZE = 100;

// サイドバーに表示するランキング件数
export const RANKING_TOP_COUNT = 3;

// 関連コンテンツの表示件数（ツールは横長カードのため少なめ）
export const RELATED_CONTENTS_SIZE: Record<ContentType, number> = {
  GAME: 4,
  TOOL: 2,
};

// 「全ランキングを見る」のスクロール先（プレイ画面からのリンクでも使うため constants/routes.ts で定義）
export { RANKING_SECTION_ID } from "@/constants/routes";

// ゲーム/ツールで出し分ける文言
export const CONTENT_TYPE_TEXT: Record<
  ContentType,
  { listLabel: string; descriptionHeading: string; howToHeading: string; actionLabel: string; relatedHeading: string }
> = {
  GAME: {
    listLabel: "ゲーム一覧",
    descriptionHeading: "ゲーム説明",
    howToHeading: "遊び方",
    actionLabel: "プレイ開始",
    relatedHeading: "関連ゲーム",
  },
  TOOL: {
    listLabel: "ツール一覧",
    descriptionHeading: "ツール説明",
    howToHeading: "使い方",
    actionLabel: "ツールを開く",
    relatedHeading: "関連ツール",
  },
};
