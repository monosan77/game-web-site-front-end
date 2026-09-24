import Image from "next/image";
import Link from "next/link";
import type { Game } from "@/app/(home)/_types/game";

export function GameCard({ game }: { game: Game }) {
  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {game.isNew && (
        <span className="absolute left-2.5 top-2.5 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white">
          NEW
        </span>
      )}

      <div className="relative h-36 w-full shrink-0">
        <Image
          src={game.thumbnail}
          alt={game.title}
          fill
          sizes="(min-width: 1024px) 293px, 50vw"
          className="object-cover"
        />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <p className="text-[10px] font-bold" style={{ color: game.accentColor }}>
          {game.category}
        </p>
        <h3 className="text-sm font-bold text-foreground">{game.title}</h3>
        <Link
          href={`/games/${game.slug}`}
          className="flex w-full items-center justify-center gap-1 rounded-2xl px-6 py-1 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          style={{ backgroundColor: game.accentColor }}
        >
          <img src="/images/home/icon-play.svg" alt="" width={11} height={11} />
          プレイ
        </Link>
      </div>
    </div>
  );
}
