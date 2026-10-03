import type { ContentSort, ContentType } from "@/types/content";
import { DEFAULT_SORT, SORT_OPTIONS } from "@/app/contents/(list)/_constants/list";

// 一覧画面の状態（すべて URL のクエリで表現する）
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

// 不正な値は無視して既定値にする
export function parseListParams(searchParams: SearchParams): ListParams {
  const type = first(searchParams.type);
  const sort = first(searchParams.sort);
  const page = Number(first(searchParams.page));

  return {
    type: type === "GAME" || type === "TOOL" ? type : undefined,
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
  if (next.type) query.set("type", next.type);
  if (next.keyword) query.set("keyword", next.keyword);
  if (next.category) query.set("category", next.category);
  if (next.sort !== DEFAULT_SORT) query.set("sort", next.sort);
  if (next.page > 1) query.set("page", String(next.page));
  const qs = query.toString();
  return qs ? `/contents?${qs}` : "/contents";
}
