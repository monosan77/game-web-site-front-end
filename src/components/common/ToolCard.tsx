import Link from "next/link";
import { Heart, Play } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";

export function ToolCard({ tool }: { tool: ContentSummary }) {
  return (
    <div className="flex h-[200px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      <div className="relative w-48 shrink-0">
        <ContentThumbnail src={tool.thumbnailUrl} alt={tool.title} sizes="192px" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-6">
        <Text as="p" variant="label" tone="muted">
          ツール
        </Text>
        <Text variant="subheading">{tool.title}</Text>
        <Text tone="muted" className="flex-1">
          {tool.description}
        </Text>

        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.detail(tool.slug)}
            className={cn(
              buttonVariants({ size: "lg" }),
              "flex-1 bg-slate-500 font-bold text-white shadow-sm hover:bg-slate-500/90",
            )}
          >
            <Play
              size={13}
              strokeWidth={1.5}
              absoluteStrokeWidth
              fill="currentColor"
              className="size-[13px]"
            />
            開く
          </Link>
          {/* TODO: 認証実装後に POST/DELETE /favorites と連携する */}
          <button
            type="button"
            aria-label="お気に入りに追加"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"
          >
            <Heart size={15} className="text-muted-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
}
