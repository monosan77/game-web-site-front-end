"use client";

import { Trophy } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { RankingRow } from "@/app/contents/[slug]/_components/RankingRow";
import {
  RANKING_SECTION_ID,
  RANKING_TOP_COUNT,
} from "@/app/contents/[slug]/_constants/detail";
import { useRanking } from "@/app/contents/[slug]/_hooks/useRanking";

export function RankingTop3Card({ slug }: { slug: string }) {
  const { data: rankings, isPending, isError } = useRanking(slug);
  const topRankings = rankings?.slice(0, RANKING_TOP_COUNT) ?? [];

  return (
    <DetailCard>
      <div className="flex h-5 items-center gap-1.5">
        <Trophy size={15} strokeWidth={1.5} absoluteStrokeWidth className="text-amber-500" />
        <Text as="h2" className="font-bold">
          ランキングTOP3
        </Text>
      </div>

      {isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="ランキングを読み込み中">
          {Array.from({ length: RANKING_TOP_COUNT }).map((_, i) => (
            <div key={i} className="h-5 animate-pulse rounded bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <Text variant="label" tone="muted" className="font-normal">
          ランキングを読み込めませんでした
        </Text>
      ) : topRankings.length === 0 ? (
        <Text variant="label" tone="muted" className="font-normal">
          まだスコアがありません
        </Text>
      ) : (
        <>
          <ol className="flex flex-col gap-2">
            {topRankings.map((entry) => (
              <li key={entry.rank}>
                <RankingRow entry={entry} />
              </li>
            ))}
          </ol>
          <a
            href={`#${RANKING_SECTION_ID}`}
            className="text-center text-xs font-medium text-primary hover:underline"
          >
            全ランキングを見る
          </a>
        </>
      )}
    </DetailCard>
  );
}
