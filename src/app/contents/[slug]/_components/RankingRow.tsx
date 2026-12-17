import { Crown, Medal, type LucideIcon } from "lucide-react";
import type { RankingEntry } from "@/types/ranking";
import { Text } from "@/components/ui/Text";

// 1〜3位のメダル（線の色は text-*、塗りは fill-* で指定）
const MEDALS: Record<number, { icon: LucideIcon; className: string }> = {
  1: { icon: Crown, className: "text-amber-500 fill-amber-400" },
  2: { icon: Medal, className: "text-slate-400 fill-slate-300" },
  3: { icon: Medal, className: "text-orange-400 fill-orange-300" },
};

function RankBadge({ rank }: { rank: number }) {
  const medal = MEDALS[rank];
  return (
    <span className="flex w-4 shrink-0 items-center justify-center">
      {medal ? (
        <>
          <medal.icon size={16} className={medal.className} />
          <span className="sr-only">{rank}位</span>
        </>
      ) : (
        <Text variant="label" tone="muted">
          {rank}
        </Text>
      )}
    </span>
  );
}

// ランキング1行分（順位・ニックネーム・スコア）。ゲストは名前の横に「ゲスト」と出す
export function RankingRow({ entry }: { entry: RankingEntry }) {
  return (
    <div className="flex h-5 items-center gap-3">
      <RankBadge rank={entry.rank} />
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <Text as="span" className="min-w-0 truncate">
          {entry.nickname}
        </Text>
        {/* ログインせずに名前を入れて登録した人。同じ名前のユーザーと見分けられるようにする */}
        {entry.isGuest && (
          <span className="shrink-0 rounded-full bg-muted px-1.5 text-[10px] leading-4 text-muted-foreground">
            ゲスト
          </span>
        )}
      </span>
      <Text as="span" variant="label" tone="muted" className="font-mono">
        {entry.score.toLocaleString()}
      </Text>
    </div>
  );
}
