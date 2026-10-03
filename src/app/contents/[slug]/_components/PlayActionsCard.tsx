import Link from "next/link";
import { Heart, Play } from "lucide-react";
import type { ContentType } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

type PlayActionsCardProps = {
  type: ContentType;
  playHref: string;
};

export function PlayActionsCard({ type, playHref }: PlayActionsCardProps) {
  return (
    <DetailCard as="div">
      <Link
        href={playHref}
        className={cn(buttonVariants(), "h-[50px] w-full font-bold shadow-lg")}
      >
        <Play size={18} fill="currentColor" className="size-[18px]" />
        {CONTENT_TYPE_TEXT[type].actionLabel}
      </Link>
      {/* TODO: 認証実装後に POST/DELETE /favorites と連携する */}
      <button
        type="button"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 w-full bg-card font-bold text-muted-foreground",
        )}
      >
        <Heart size={18} strokeWidth={1.25} absoluteStrokeWidth className="size-[18px]" />
        お気に入りに追加
      </button>
    </DetailCard>
  );
}
