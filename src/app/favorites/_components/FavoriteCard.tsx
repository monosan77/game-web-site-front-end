import Link from "next/link";
import { Play } from "lucide-react";
import type { Favorite } from "@/types/favorite";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { FavoriteIconButton } from "@/components/common/FavoriteIconButton";
import { CONTENT_TYPE_LABEL } from "@/app/favorites/_constants/favorites";

// お気に入り一覧のカード。GET /favorites はカテゴリを返さないため、共通の ContentCard ではなく種類（ゲーム/ツール）を表示する
export function FavoriteCard({ favorite }: { favorite: Favorite }) {
  const label = CONTENT_TYPE_LABEL[favorite.type];

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      <div className="relative h-36 w-full shrink-0">
        <ContentThumbnail src={favorite.thumbnailUrl} alt={favorite.title} sizes="(min-width: 1024px) 240px, 50vw" />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <Text as="p" variant="micro" tone="muted">
          {label.type}
        </Text>
        <Text variant="subheading" className="text-sm">
          {/* タイトルのリンク範囲（::after）をカード全体に広げ、ボタン以外のどこを押しても詳細画面へ遷移させる */}
          <Link
            href={ROUTES.detail(favorite.slug)}
            className="after:absolute after:inset-0 after:z-20 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {favorite.title}
          </Link>
        </Text>
        {/* relative z-30 でカード全体のリンク（z-20）より前面に出す */}
        <div className="relative z-30 flex items-center gap-2">
          <Link
            href={ROUTES.play(favorite.slug)}
            aria-label={`${favorite.title}を${label.action}`}
            className={cn(buttonVariants({ size: "sm" }), "flex-1 rounded-2xl text-sm font-semibold shadow-sm")}
          >
            <Play size={11} fill="currentColor" className="size-[11px]" />
            {label.action}
          </Link>
          <FavoriteIconButton contentId={favorite.id} iconSize={15} className="size-8 border bg-card" />
        </div>
      </div>
    </div>
  );
}
