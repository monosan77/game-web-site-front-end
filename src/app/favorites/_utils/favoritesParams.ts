import { ROUTES } from "@/constants/routes";

export type SearchParams = Record<string, string | string[] | undefined>;

// 不正な値は1ページ目として扱う
export function parsePage(searchParams: SearchParams): number {
  const value = searchParams.page;
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

// 1ページ目はクエリを省略する
export function buildFavoritesHref(page: number): string {
  return page > 1 ? `${ROUTES.favorites}?page=${page}` : ROUTES.favorites;
}
