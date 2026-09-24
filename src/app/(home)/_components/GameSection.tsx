import Link from "next/link";
import type { Game } from "@/app/(home)/_types/game";
import { GameCard } from "@/app/(home)/_components/GameCard";

type GameSectionProps = {
  icon: string;
  title: string;
  games: Game[];
  moreHref?: string;
};

export function GameSection({ icon, title, games, moreHref }: GameSectionProps) {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src={icon} alt="" width={20} height={20} />
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
        </div>
        {moreHref && (
          <Link
            href={moreHref}
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            もっと見る
            <img
              src="/images/home/icon-chevron-right.svg"
              alt=""
              width={14}
              height={14}
            />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {games.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
    </section>
  );
}
