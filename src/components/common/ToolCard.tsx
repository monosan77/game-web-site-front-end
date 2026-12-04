import Link from "next/link";
import { Play } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { FavoriteIconButton } from "@/components/common/FavoriteIconButton";

export function ToolCard({ tool }: { tool: ContentSummary }) {
  return (
    <div className="flex h-[200px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      <div className="relative w-28 shrink-0 sm:w-48">
        <ContentThumbnail src={tool.thumbnailUrl} alt={tool.title} sizes="(min-width: 640px) 192px, 112px" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4 sm:p-6">
        <Text as="p" variant="label" tone="muted">
          ツール
        </Text>
        <Text variant="subheading">{tool.title}</Text>
        {/* 余った高さは外側の箱で埋め、説明文そのものは伸ばさない（伸ばすと line-clamp で隠した行がはみ出して見える）。
            カードの高さは固定のため、PC・スマホとも2行まで */}
        <div className="min-h-0 flex-1">
          <Text tone="muted" className="line-clamp-2">
            {tool.description}
          </Text>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.detail(tool.slug)}
            className={cn(
              buttonVariants({ size: "lg" }),
              "flex-1 bg-slate-500 font-bold text-white shadow-sm hover:bg-slate-500/90",
            )}
          >
            <Play size={13} strokeWidth={1.5} absoluteStrokeWidth fill="currentColor" className="size-[13px]" />
            開く
          </Link>
          <FavoriteIconButton contentId={tool.id} iconSize={15} className="border" />
        </div>
      </div>
    </div>
  );
}
