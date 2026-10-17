import type { ContentType } from "@/types/content";

// 1ページの表示件数
export const FAVORITES_PAGE_SIZE = 20;

export const CONTENT_TYPE_LABEL: Record<ContentType, { type: string; action: string }> = {
  GAME: { type: "ゲーム", action: "プレイ" },
  TOOL: { type: "ツール", action: "開く" },
};
