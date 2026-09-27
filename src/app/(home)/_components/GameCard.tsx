import Image from "next/image";
import Link from "next/link";
import type { ContentSummary } from "@/types/content";
import { ContentThumbnail } from "@/app/(home)/_components/ContentThumbnail";
import { getCategoryColor, isNewContent } from "@/app/(home)/_utils/content";

export function GameCard({ game }: { game: ContentSummary }) {
  const accentColor = getCategoryColor(game.category.slug);

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      {isNewContent(game.createdAt) && (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white">
          NEW
        </span>
      )}

      <div className="relative h-36 w-full shrink-0">
        <ContentThumbnail
          src={game.thumbnailUrl}
          alt={game.title}
          sizes="(min-width: 1024px) 293px, 50vw"
        />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <p className="text-[10px] font-bold" style={{ color: accentColor }}>
          {game.category.name}
        </p>
        <h3 className="text-sm font-bold text-foreground">{game.title}</h3>
        <Link
          href={`/games/${game.slug}`}
          className="flex w-full items-center justify-center gap-1 rounded-2xl px-6 py-1 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          <Image
            src="/images/home/icon-play.svg"
            alt=""
            width={11}
            height={11}
          />
          プレイ
        </Link>
      </div>
    </div>
  );
}
