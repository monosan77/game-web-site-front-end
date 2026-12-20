import type { ContentSort, ContentType } from "@/types/content";
import { LIST_PATHS, ROUTES } from "@/constants/routes";
import { DEFAULT_SORT, SORT_OPTIONS } from "@/app/(list)/_constants/list";

// 一覧画面の状態。種類はパス（/games・/tools・/contents）で、それ以外は URL のクエリで表現する
export type ListParams = {
  type?: ContentType;
  keyword?: string;
  category?: string;
  sort: ContentSort;
  page: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed : undefined;
}

// 一覧画面のパスから種類を決める（/contents は undefined = すべて）
export function typeFromListPath(pathname: string): ContentType | undefined {
  if (pathname === LIST_PATHS.GAME) return "GAME";
  if (pathname === LIST_PATHS.TOOL) return "TOOL";
  return undefined;
}

// 不正な値は無視して既定値にする（種類はパスで決まるため、クエリの type は見ない）
export function parseListParams(searchParams: SearchParams, type?: ContentType): ListParams {
  const sort = first(searchParams.sort);
  const page = Number(first(searchParams.page));

  return {
    type,
    keyword: first(searchParams.keyword),
    category: first(searchParams.category),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? (sort as ContentSort) : DEFAULT_SORT,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

// 現在の状態の一部を変えた一覧画面の URL を作る（既定値のクエリは省略する）
export function buildListHref(params: ListParams, overrides: Partial<ListParams> = {}): string {
  const next = { ...params, ...overrides };
  const query = new URLSearchParams();
  if (next.keyword) query.set("keyword", next.keyword);
  if (next.category) query.set("category", next.category);
  if (next.sort !== DEFAULT_SORT) query.set("sort", next.sort);
  if (next.page > 1) query.set("page", String(next.page));
  const qs = query.toString();
  const path = ROUTES.contents(next.type);
  return qs ? `${path}?${qs}` : path;
}
