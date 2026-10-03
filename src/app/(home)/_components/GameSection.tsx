import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { EmptyMessage } from "@/app/(home)/_components/EmptyMessage";
import { ContentCard } from "@/components/common/ContentCard";

type GameSectionProps = {
  icon: LucideIcon;
  title: string;
  games: ContentSummary[];
  moreHref?: string;
};

export function GameSection({ icon: Icon, title, games, moreHref }: GameSectionProps) {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Icon size={20} className="text-primary" />
          <Text variant="heading">{title}</Text>
        </div>
        {moreHref && (
          <Link
            href={moreHref}
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            もっと見る
            <ChevronRight size={14} />
          </Link>
        )}
      </div>

      {games.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <ContentCard key={game.id} content={game} />
          ))}
        </div>
      ) : (
        <EmptyMessage>ゲームはまだありません</EmptyMessage>
      )}
    </section>
  );
}
