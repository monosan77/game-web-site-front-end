import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/app/(home)/_constants/categoryColors";
import { NEW_BADGE_DAYS } from "@/app/(home)/_constants/home";

const DAY_MS = 24 * 60 * 60 * 1000;

export function isNewContent(createdAt: string, now: Date = new Date()): boolean {
  return now.getTime() - new Date(createdAt).getTime() <= NEW_BADGE_DAYS * DAY_MS;
}

export function getCategoryColor(categorySlug: string): string {
  return CATEGORY_COLORS[categorySlug] ?? DEFAULT_CATEGORY_COLOR;
}
