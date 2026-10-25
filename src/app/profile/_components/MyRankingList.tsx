import Link from "next/link";
import { ChevronRight, Crown, Medal, type LucideIcon } from "lucide-react";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import type { MyRanking } from "@/types/profile";
import { getCategoryColor } from "@/utils/content";

// 1〜3位のメダル（ゲーム詳細のランキングと同じ配色）
const MEDALS: Record<number, { icon: LucideIcon; className: string }> = {
  1: { icon: Crown, className: "text-amber-500 fill-amber-400" },
  2: { icon: Medal, className: "text-slate-400 fill-slate-300" },
  3: { icon: Medal, className: "text-orange-400 fill-orange-300" },
};

function RankLabel({ rank }: { rank: number }) {
  const medal = MEDALS[rank];
  return (
    <span className="flex items-center gap-1">
      {medal && <medal.icon size={16} className={medal.className} />}
      <Text as="span" variant="subheading">
        {rank.toLocaleString()}位
      </Text>
    </span>
  );
}

// マイランキング（ゲームごとのベストスコアと現在順位。行クリックでゲーム詳細へ）
export function MyRankingList({ rankings }: { rankings: MyRanking[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {rankings.map(({ content, bestScore, rank }) => (
        <li key={content.id}>
          <Link
            href={ROUTES.detail(content.slug)}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:gap-4 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl sm:h-14 sm:w-24">
              <ContentThumbnail src={content.thumbnailUrl} alt="" sizes="96px" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Text as="span" variant="micro" tone="inherit" style={{ color: getCategoryColor(content.category.slug) }}>
                {content.category.name}
              </Text>
              <Text as="span" variant="subheading" className="truncate text-sm">
                {content.title}
              </Text>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <RankLabel rank={rank} />
              <Text as="span" variant="label" tone="muted" className="font-normal">
                ベストスコア <span className="font-mono">{bestScore.toLocaleString()}</span>
              </Text>
            </div>
            <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
