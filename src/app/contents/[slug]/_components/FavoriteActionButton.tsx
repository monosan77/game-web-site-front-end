"use client";

import { Heart, LoaderCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useToggleFavorite } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";

// サイドバーの「お気に入りに追加」ボタン（ログイン状態に依存するため Client Component に切り出す）
export function FavoriteActionButton({ contentId }: { contentId: string }) {
  const { isFavorite, toggle, isLoading, isPending } = useToggleFavorite(contentId);
  console.log("isFavorite", isFavorite, "isPending", isPending);
  const busy = isLoading || isPending;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={isLoading ? undefined : isFavorite}
      aria-busy={busy}
      aria-label={isLoading ? "お気に入りの状態を読み込み中" : undefined}
      className={cn(
        buttonVariants({ variant: "outline" }),
        // 通信中もスピナーが見えるよう、disabled の半透明（opacity-50）を弱める
        "h-11 w-full bg-card font-bold disabled:opacity-70",
        isFavorite
          ? "border-rose-200 text-rose-500 hover:text-rose-500"
          : "text-muted-foreground",
      )}
    >
      {busy ? (
        <LoaderCircle
          size={18}
          strokeWidth={1.25}
          absoluteStrokeWidth
          className="size-[18px] animate-spin motion-reduce:animate-none"
        />
      ) : (
        <Heart
          size={18}
          strokeWidth={1.25}
          absoluteStrokeWidth
          className={cn("size-[18px]", isFavorite && "fill-current")}
        />
      )}
      {/* 状態の取得中は登録済みかどうか分からないため、文言を出さずスピナーだけにする */}
      {!isLoading && (isFavorite ? "お気に入り登録済み" : "お気に入りに追加")}
    </button>
  );
}
