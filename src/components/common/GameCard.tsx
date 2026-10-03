import Link from "next/link";
import { Play } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { getCategoryColor, isNewContent } from "@/utils/content";

export function GameCard({ game }: { game: ContentSummary }) {
  const accentColor = getCategoryColor(game.category.slug);

  return (
    <div className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      {isNewContent(game.createdAt) && (
        <Text
          variant="micro"
          tone="inherit"
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-sky-500 px-2 py-0.5 text-white"
        >
          NEW
        </Text>
      )}

      <div className="relative h-36 w-full shrink-0">
        <ContentThumbnail
          src={game.thumbnailUrl}
          alt={game.title}
          sizes="(min-width: 1024px) 293px, 50vw"
        />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <Text as="p" variant="micro" tone="inherit" style={{ color: accentColor }}>
          {game.category.name}
        </Text>
        <Text variant="subheading" className="text-sm">
          {/* タイトルのリンク範囲（::after）をカード全体に広げ、カードのどこを押しても詳細画面へ遷移させる */}
          <Link
            href={ROUTES.detail(game.slug)}
            className="after:absolute after:inset-0 after:z-20 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {game.title}
          </Link>
        </Text>
        {/* 遷移先はカード全体のリンクと同じため、見た目だけのボタンにする（押下はカード全体のリンクが受ける） */}
        {/* 背景色はカテゴリ色を style で指定するため、ホバーは opacity で表現する */}
        <span
          aria-hidden
          className={cn(
            buttonVariants({ size: "sm" }),
            "w-full rounded-2xl text-sm font-semibold text-white shadow-sm group-hover:opacity-90",
          )}
          style={{ backgroundColor: accentColor }}
        >
          <Play size={11} fill="currentColor" className="size-[11px]" />
          プレイ
        </span>
      </div>
    </div>
  );
}
