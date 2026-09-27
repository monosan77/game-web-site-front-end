import Image from "next/image";
import Link from "next/link";
import type { ContentSummary } from "@/types/content";
import { ContentThumbnail } from "@/app/(home)/_components/ContentThumbnail";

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
        <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold text-white">
          {game.category.name}
        </span>
        <h3 className="text-3xl font-bold tracking-[-0.9px] text-white sm:text-4xl">
          {game.title}
        </h3>
        {game.description && (
          <p className="max-w-md text-base leading-relaxed text-white/75">
            {game.description}
          </p>
        )}
        <Link
          href={`/games/${game.slug}`}
          className="mt-2 flex items-center gap-1 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-[#6366f1] shadow-sm transition-opacity hover:opacity-90"
        >
          今すぐプレイ
          <Image
            src="/images/home/icon-arrow-right.svg"
            alt=""
            width={18}
            height={18}
          />
        </Link>
      </div>
    </div>
  );
}
