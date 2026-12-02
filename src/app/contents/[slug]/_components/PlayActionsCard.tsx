import Link from "next/link";
import { Play } from "lucide-react";
import type { ContentType } from "@/types/content";
import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { FavoriteActionButton } from "@/app/contents/[slug]/_components/FavoriteActionButton";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

type PlayActionsCardProps = {
  contentId: string;
  type: ContentType;
  playHref: string;
};

export function PlayActionsCard({
  contentId,
  type,
  playHref,
}: PlayActionsCardProps) {
  return (
    <DetailCard as="div">
      <Link
        href={playHref}
        className={cn(buttonVariants(), "h-[50px] w-full font-bold shadow-lg")}
      >
        <Play size={18} fill="currentColor" className="size-[18px]" />
        {CONTENT_TYPE_TEXT[type].actionLabel}
      </Link>
      <FavoriteActionButton contentId={contentId} />
    </DetailCard>
  );
}
