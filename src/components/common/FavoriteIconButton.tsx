"use client";

import { Heart } from "lucide-react";
import { useToggleFavorite } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";

type FavoriteIconButtonProps = {
  contentId: string;
  iconSize: number;
  // 省略時は lucide の既定の線幅
  iconStrokeWidth?: number;
  // 枠線の太さ・サイズなどボタンごとの見た目
  className?: string;
};

// ハートアイコンだけのお気に入りボタン（カード・詳細画面のタイトル横で使う）
// アイコンだけのボタンにスピナーは過剰なため、状態の取得中は場所だけ確保して隠し、通信中はハートを薄くして押せなくする
export function FavoriteIconButton({ contentId, iconSize, iconStrokeWidth, className }: FavoriteIconButtonProps) {
  const { isFavorite, toggle, isLoading, isPending } = useToggleFavorite(contentId);

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isLoading || isPending}
      aria-pressed={isFavorite}
      aria-busy={isPending}
      aria-label={isFavorite ? "お気に入りから削除" : "お気に入りに追加"}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full border-border transition-all hover:scale-110 hover:bg-muted active:scale-95 disabled:pointer-events-none motion-reduce:transition-colors motion-reduce:hover:scale-100",
        isLoading && "invisible",
        isPending && "opacity-50",
        className,
      )}
    >
      <Heart
        size={iconSize}
        strokeWidth={iconStrokeWidth}
        absoluteStrokeWidth={iconStrokeWidth !== undefined}
        className={isFavorite ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}
      />
    </button>
  );
}
