import { apiFetch } from "@/lib/api-client";
import type { Category } from "@/types/content";

type CategoryListResponse = {
  categories: Category[];
};

// カテゴリはほとんど変わらないため ISR で1日キャッシュする
const REVALIDATE_SECONDS = 60 * 60 * 24;

export async function getCategories(): Promise<Category[]> {
  const res = await apiFetch<CategoryListResponse>("/categories", {
    next: { revalidate: REVALIDATE_SECONDS },
  });
  return res.categories;
}
