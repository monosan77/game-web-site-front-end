import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  formatStopwatch,
  lapRows,
  stopwatchElapsed,
  type StopwatchState,
} from "@/app/play/[slug]/_tools/timerStopwatch/logic";

type StopwatchPanelProps = {
  stopwatch: StopwatchState;
  now: number;
  onStart: () => void;
  onPause: () => void;
  onLap: () => void;
  onReset: () => void;
};

// 1/100 秒の部分を小さく表示する
function Digits({ ms }: { ms: number }) {
  const text = formatStopwatch(ms);
  const dot = text.lastIndexOf(".");
  return (
    <span className="font-extrabold tracking-tight tabular-nums">
      <span className="text-6xl sm:text-7xl">{text.slice(0, dot)}</span>
      <span className="text-3xl text-muted-foreground sm:text-4xl">{text.slice(dot)}</span>
    </span>
  );
}

export function StopwatchPanel({ stopwatch, now, onStart, onPause, onLap, onReset }: StopwatchPanelProps) {
  const running = stopwatch.status === "running";
  const elapsed = stopwatchElapsed(stopwatch, now);
  const rows = lapRows(stopwatch.laps);
  // 今計っているラップ（最後のラップから今まで）
  const currentLap = elapsed - (stopwatch.laps.at(-1) ?? 0);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex min-h-[200px] w-full flex-col items-center justify-center gap-1 sm:min-h-[240px]">
        <Digits ms={elapsed} />
        <span className="h-5 text-sm font-bold text-muted-foreground tabular-nums">
          {stopwatch.laps.length > 0
            ? `ラップ ${stopwatch.laps.length + 1}  ${formatStopwatch(currentLap)}`
            : stopwatch.status === "paused"
              ? "一時停止中"
              : ""}
        </span>
      </div>

      <div className="flex w-full max-w-[360px] gap-3">
        {running ? (
          <Button variant="outline" size="lg" onClick={onLap} className="h-12 flex-1 font-bold">
            <Flag className="size-[18px]" />
            ラップ
          </Button>
        ) : (
          <Button
            variant="outline"
            size="lg"
            onClick={onReset}
            disabled={stopwatch.status === "idle"}
            className="h-12 flex-1 font-bold"
          >
            <RotateCcw className="size-[18px]" />
            リセット
          </Button>
        )}
        {running ? (
          <Button size="lg" onClick={onPause} className="h-12 flex-1 font-bold">
            <Pause className="size-[18px]" />
            一時停止
          </Button>
        ) : (
          <Button size="lg" onClick={onStart} className="h-12 flex-1 font-bold">
            <Play className="size-[18px]" />
            {stopwatch.status === "paused" ? "再開" : "スタート"}
          </Button>
        )}
      </div>

      {rows.length > 0 && (
        <ol className="w-full divide-y divide-border rounded-2xl border border-border bg-card text-sm tabular-nums">
          {rows.map((row) => (
            <li key={row.number} className="grid grid-cols-[4rem_1fr_1fr] items-center px-4 py-2.5">
              <span className="font-bold text-muted-foreground">ラップ {row.number}</span>
              <span
                className={cn(
                  "text-right font-bold",
                  row.fastest ? "text-emerald-600" : row.slowest ? "text-rose-600" : "text-foreground",
                )}
              >
                {formatStopwatch(row.lapMs)}
              </span>
              <span className="text-right text-muted-foreground">{formatStopwatch(row.totalMs)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
