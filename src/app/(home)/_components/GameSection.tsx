import Image from "next/image";
import Link from "next/link";
import type { ContentSummary } from "@/types/content";
import { EmptyMessage } from "@/app/(home)/_components/EmptyMessage";
import { GameCard } from "@/app/(home)/_components/GameCard";

type GameSectionProps = {
  icon: string;
  title: string;
  games: ContentSummary[];
  moreHref?: string;
};

export function GameSection({ icon, title, games, moreHref }: GameSectionProps) {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image src={icon} alt="" width={20} height={20} />
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
        </div>
        {moreHref && (
          <Link
            href={moreHref}
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            もっと見る
            <Image
              src="/images/home/icon-chevron-right.svg"
              alt=""
              width={14}
              height={14}
            />
          </Link>
        )}
      </div>

      {games.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <EmptyMessage>ゲームはまだありません</EmptyMessage>
      )}
    </section>
  );
}
