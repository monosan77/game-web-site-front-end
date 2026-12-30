"use client";

import { Medal } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { useBestScore } from "@/hooks/useBestScore";

// 自分のベストスコア。ログイン中は順位も出す。まだ記録がないとき（と、読み込み中）は何も出さない
export function PersonalBest({ slug }: { slug: string }) {
  const { best, rank } = useBestScore(slug);
  if (!best) {
    return null;
  }

  return (
    // data-testid は E2E テストで、画面の幅で出し分けている2つのうち見えている方を選ぶための目印
    <div
      data-testid="personal-best"
      className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-2.5"
    >
      <span className="flex items-center gap-1.5">
        <Medal size={16} className="text-amber-600" />
        <Text as="span" variant="label" className="font-bold">
          自己ベスト
        </Text>
      </span>
      <span className="flex items-baseline gap-2 tabular-nums">
        <span className="text-lg font-extrabold text-foreground">{best.toLocaleString()} 点</span>
        {rank !== null && (
          <Text as="span" variant="label" tone="muted">
            {rank.toLocaleString()} 位
          </Text>
        )}
      </span>
    </div>
  );
}
