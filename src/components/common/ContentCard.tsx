import Link from "next/link";
import { Play } from "lucide-react";
import type { ContentSummary, ContentType } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { FavoriteIconButton } from "@/components/common/FavoriteIconButton";
import { getCategoryColor, isNewContent } from "@/utils/content";

// ボタンの文言（ゲームは「プレイ」、ツールは「開く」）
const ACTION_LABEL: Record<ContentType, string> = {
  GAME: "プレイ",
  TOOL: "開く",
};

// ゲーム/ツール共通のカード（縦長）。HOME・一覧・詳細の関連ゲームで使う
// eagerImage: 開いてすぐ見える場所のカードで true にする（ContentThumbnail の eager）
export function ContentCard({ content, eagerImage = false }: { content: ContentSummary; eagerImage?: boolean }) {
  const accentColor = getCategoryColor(content.category.slug);
  const actionLabel = ACTION_LABEL[content.type];

  return (
    <div className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      {isNewContent(content.publishedAt) && (
        <Text
          variant="micro"
          tone="inherit"
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-sky-700 px-2 py-0.5 text-white"
        >
          NEW
        </Text>
      )}

      <div className="relative h-36 w-full shrink-0">
        <ContentThumbnail
          src={content.thumbnailUrl}
          alt={content.title}
          sizes="(min-width: 1024px) 293px, 50vw"
          eager={eagerImage}
        />
        {/* z-30 でカード全体のリンク（z-20）より前面に出す */}
        <FavoriteIconButton
          contentId={content.id}
          iconSize={18}
          iconStrokeWidth={1.25}
          className="absolute right-2.5 top-2.5 z-30 rounded-[18px] border-2 bg-background"
        />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <Text as="p" variant="micro" tone="inherit" style={{ color: accentColor }}>
          {content.category.name}
        </Text>
        <Text variant="subheading" className="text-sm">
          {/* タイトルのリンク範囲（::after）をカード全体に広げ、ボタン以外のどこを押しても詳細画面へ遷移させる */}
          <Link
            href={ROUTES.detail(content.slug)}
            className="after:absolute after:inset-0 after:z-20 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {content.title}
          </Link>
        </Text>
        {/* ボタンは詳細画面を経由せず、そのままゲーム開始／ツールを開く */}
        {/* relative z-30 でカード全体のリンク（z-20）より前面に出す */}
        {/* 背景色はカテゴリ色を style で指定するため、ホバーは opacity で表現する */}
        <Link
          href={ROUTES.play(content.slug)}
          aria-label={`${content.title}を${actionLabel}`}
          className={cn(
            buttonVariants({ size: "sm" }),
            "relative z-30 w-full rounded-2xl text-sm font-semibold text-white shadow-sm hover:opacity-90",
          )}
          style={{ backgroundColor: accentColor }}
        >
          <Play size={11} fill="currentColor" className="size-[11px]" />
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
