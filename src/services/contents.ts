import { apiFetch } from "@/lib/api-client";
import type {
  ContentDetail,
  ContentListParams,
  ContentListResponse,
} from "@/types/content";

// 公開データのため ISR で3600秒キャッシュする。
// 開発中はマイグレーション等による DB の変更をすぐ確認できるよう、キャッシュしない（0）
const REVALIDATE_SECONDS = process.env.NODE_ENV === "development" ? 0 : 60 * 60;

export function getContents(
  params: ContentListParams = {},
): Promise<ContentListResponse> {
  return apiFetch<ContentListResponse>("/contents", {
    query: params,
    next: { revalidate: REVALIDATE_SECONDS },
  });
}

// プレイ画面を開いたときに呼び、プレイ回数を数える（ログイン不要）
export function recordPlay(slug: string): Promise<void> {
  return apiFetch<void>(`/contents/${encodeURIComponent(slug)}/plays`, { method: "POST" });
}

export function getContent(slug: string): Promise<ContentDetail> {
  return apiFetch<ContentDetail>(`/contents/${encodeURIComponent(slug)}`, {
    next: { revalidate: REVALIDATE_SECONDS },
  });
}
