import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { hasInAppHistory } from "@/lib/navigationHistory";

// プレイ画面を閉じる。ブラウザバックでプレイ画面に戻らないよう、履歴にプレイ画面を残さない
// （サイト内から来た場合は履歴を1つ戻り、URL 直接入力などで来た場合は詳細画面で置き換える）
export function useLeavePlay(slug: string) {
  const router = useRouter();

  return useCallback(() => {
    if (hasInAppHistory()) {
      router.back();
    } else {
      router.replace(ROUTES.detail(slug));
    }
  }, [router, slug]);
}
