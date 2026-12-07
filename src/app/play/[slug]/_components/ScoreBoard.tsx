import { Text } from "@/components/ui/Text";

type ScoreBoardProps = {
  score: number;
  best: number;
  // 直前に増えた点数。key が変わるたびに「+N」を浮かび上がらせる
  gain: { value: number; key: number } | null;
};

function ScoreCard({ label, value, children }: { label: string; value: number; children?: React.ReactNode }) {
  return (
    // 高さの低い画面では、盤面を広げるため1行（ラベルと値を横に並べる）にする
    <div className="relative flex min-w-28 flex-col items-center rounded-2xl border border-border bg-card px-5 py-2 shadow-sm short:min-w-0 short:flex-row short:items-baseline short:gap-2 short:rounded-xl short:px-3 short:py-1">
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <span className="text-2xl font-extrabold tabular-nums text-foreground short:text-lg">
        {value.toLocaleString()}
      </span>
      {children}
    </div>
  );
}

export function ScoreBoard({ score, best, gain }: ScoreBoardProps) {
  return (
    <div className="flex items-stretch gap-3" aria-live="polite">
      <ScoreCard label="スコア" value={score}>
        {gain && (
          <span
            key={gain.key}
            aria-hidden
            className="pointer-events-none absolute -top-1 right-2 animate-score-gain text-sm font-extrabold text-primary motion-reduce:hidden"
          >
            +{gain.value}
          </span>
        )}
      </ScoreCard>
      <ScoreCard label="ベスト" value={Math.max(best, score)} />
    </div>
  );
}
