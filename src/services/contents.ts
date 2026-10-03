import { apiFetch } from "@/lib/api-client";
import type {
  ContentDetail,
  ContentListParams,
  ContentListResponse,
} from "@/types/content";

// 公開データのため ISR で3600秒キャッシュする
const REVALIDATE_SECONDS = 60 * 60;

export function getContents(
  params: ContentListParams = {},
): Promise<ContentListResponse> {
  return apiFetch<ContentListResponse>("/contents", {
    query: params,
    next: { revalidate: REVALIDATE_SECONDS },
  });
}

export function getContent(slug: string): Promise<ContentDetail> {
  return apiFetch<ContentDetail>(`/contents/${encodeURIComponent(slug)}`, {
    next: { revalidate: REVALIDATE_SECONDS },
  });
}
