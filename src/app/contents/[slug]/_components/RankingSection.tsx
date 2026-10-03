"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { RankingRow } from "@/app/contents/[slug]/_components/RankingRow";
import { RANKING_SECTION_ID } from "@/app/contents/[slug]/_constants/detail";
import { useRanking } from "@/app/contents/[slug]/_hooks/useRanking";

function RankingEmpty({ playHref }: { playHref: string }) {
  return (
    <DetailCard id={RANKING_SECTION_ID} className="scroll-mt-24 items-center text-center">
      <Trophy size={28} strokeWidth={1.5} absoluteStrokeWidth className="text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <Text as="p" className="font-medium">
          まだスコアがありません
        </Text>
        <Text as="p" variant="label" tone="muted" className="font-normal">
          プレイしてランキングに参加しよう！
        </Text>
      </div>
      <Link href={playHref} className={buttonVariants({ className: "font-bold shadow-lg" })}>
        プレイする
      </Link>
    </DetailCard>
  );
}

export function RankingSection({ slug, playHref }: { slug: string; playHref: string }) {
  const { data: rankings, isPending, isError } = useRanking(slug);

  if (!isPending && !isError && rankings.length === 0) {
    return <RankingEmpty playHref={playHref} />;
  }

  return (
    <DetailCard id={RANKING_SECTION_ID} className="scroll-mt-24">
      <div className="flex items-center gap-2">
        <Trophy size={18} strokeWidth={1.5} absoluteStrokeWidth className="text-amber-500" />
        <Text variant="heading">ランキング TOP 100</Text>
      </div>

      {isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="ランキングを読み込み中">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <Text tone="muted" className="py-6 text-center">
          ランキングを読み込めませんでした。時間をおいて再度お試しください。
        </Text>
      ) : (
        <ol>
          {rankings.map((entry) => (
            <li key={entry.rank} className="border-t border-border px-2 py-3.5">
              <RankingRow entry={entry} />
            </li>
          ))}
        </ol>
      )}
    </DetailCard>
  );
}
