import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";

export function FeaturedGameBanner({ game }: { game: ContentSummary }) {
  return (
    <div
      className="flex w-full flex-col items-start gap-6 overflow-hidden rounded-3xl p-8 sm:flex-row sm:items-center sm:gap-8 sm:p-14"
      style={{
        backgroundImage:
          "linear-gradient(165deg, rgb(99, 102, 241) 0%, rgb(139, 92, 246) 100%)",
      }}
    >
      <div className="relative size-32 shrink-0 overflow-hidden rounded-2xl shadow-[0_25px_25px_rgba(0,0,0,0.15)] sm:size-40">
        <ContentThumbnail src={game.thumbnailUrl} alt={game.title} sizes="160px" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <Text
          variant="label"
          tone="inherit"
          className="rounded-full bg-white/20 px-2.5 py-1 text-white"
        >
          {game.category.name}
        </Text>
        <Text
          as="h3"
          variant="title"
          tone="inherit"
          className="tracking-[-0.9px] text-white sm:text-4xl"
        >
          {game.title}
        </Text>
        {game.description && (
          <Text
            tone="inherit"
            className="max-w-md text-base leading-relaxed text-white/75"
          >
            {game.description}
          </Text>
        )}
        <Link
          href={ROUTES.detail(game.slug)}
          className={cn(
            buttonVariants(),
            "mt-2 h-11 bg-white font-bold text-[#6366f1] shadow-sm hover:bg-white/90",
          )}
        >
          今すぐプレイ
          <ArrowRight
            size={18}
            strokeWidth={4 / 3}
            absoluteStrokeWidth
            className="size-[18px]"
          />
        </Link>
      </div>
    </div>
  );
}
