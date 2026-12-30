import { Sparkles } from "lucide-react";
import { Text } from "@/components/ui/Text";
import type { BestComparison } from "@/app/play/[slug]/_utils/compareWithBest";

function BestBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
      <Sparkles size={14} />
      {children}
    </span>
  );
}

// リザルトの、自己ベストとの比較
export function BestResult({ comparison }: { comparison: BestComparison }) {
  switch (comparison.kind) {
    case "first":
      return <BestBadge>はじめての記録！</BestBadge>;
    case "new":
      return (
        <>
          <BestBadge>ベストスコア更新！</BestBadge>
          <Text variant="label" tone="muted" className="tabular-nums">
            前のベスト {comparison.previousBest.toLocaleString()} 点から +{comparison.diff.toLocaleString()} 点
          </Text>
        </>
      );
    case "tie":
      return <BestBadge>自己ベストと同じ点！</BestBadge>;
    case "below":
      return (
        <Text variant="label" tone="muted" className="tabular-nums">
          自己ベスト {comparison.best.toLocaleString()} 点まで、あと{" "}
          <span className="text-base font-extrabold text-primary">{comparison.diff.toLocaleString()}</span> 点
        </Text>
      );
  }
}
