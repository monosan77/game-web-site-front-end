import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/constants/categoryColors";
import { NEW_BADGE_DAYS } from "@/constants/content";

const DAY_MS = 24 * 60 * 60 * 1000;

// 公開してから NEW_BADGE_DAYS 日以内か（下書きは NEW にしない）
export function isNewContent(publishedAt: string | null, now: Date = new Date()): boolean {
  if (publishedAt === null) {
    return false;
  }
  return now.getTime() - new Date(publishedAt).getTime() <= NEW_BADGE_DAYS * DAY_MS;
}

export function getCategoryColor(categorySlug: string): string {
  return CATEGORY_COLORS[categorySlug] ?? DEFAULT_CATEGORY_COLOR;
}
