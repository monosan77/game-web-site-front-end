import { useEffect, useRef } from "react";
import { recordPlay } from "@/services/contents";
import { trackEvent } from "@/lib/analytics";
import type { ContentType } from "@/types/content";

// プレイ画面を開いたときに1回だけプレイ回数を数える（ゲームのリスタートでは数えない）。
// 数えられなくても遊ぶのには影響しないので、失敗は無視する
export function useRecordPlay(slug: string, type: ContentType, enabled: boolean) {
  const recordedRef = useRef(false);

  useEffect(() => {
    // 開発時の StrictMode で effect が2回走っても、1回だけ送る
    if (!enabled || recordedRef.current) {
      return;
    }
    recordedRef.current = true;
    recordPlay(slug).catch(() => {});
    trackEvent("play_content", { content_slug: slug, content_type: type });
  }, [slug, type, enabled]);
}
