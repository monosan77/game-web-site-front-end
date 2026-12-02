import { Pause, Play, RotateCcw, BellOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { MAX_TIMER_MINUTES, TIMER_PRESETS_MINUTES } from "@/app/play/[slug]/_tools/timerStopwatch/constants";
import { formatTimer, timerRemaining, type TimerState } from "@/app/play/[slug]/_tools/timerStopwatch/logic";

const RING_RADIUS = 90;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

type TimerPanelProps = {
  timer: TimerState;
  now: number;
  onSetDuration: (ms: number) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
};

function clampInt(value: string, max: number): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
}

export function TimerPanel({ timer, now, onSetDuration, onStart, onPause, onReset }: TimerPanelProps) {
  const remaining = timerRemaining(timer, now);
  const progress = timer.durationMs > 0 ? remaining / timer.durationMs : 0;
  const finished = timer.status === "finished";
  const editable = timer.status === "idle" || finished;
  const minutes = Math.floor(timer.durationMs / 60000);
  const seconds = Math.floor((timer.durationMs % 60000) / 1000);

  return (
    <div className="flex flex-col items-center gap-6">
      {/* 残り時間と、残りの割合のリング */}
      <div className="relative aspect-square w-full max-w-[300px]">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90">
          <circle cx="100" cy="100" r={RING_RADIUS} fill="none" strokeWidth="10" className="stroke-slate-200" />
          <circle
            cx="100"
            cy="100"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
            className={cn(
              "stroke-primary transition-[stroke-dashoffset] duration-100 ease-linear",
              finished && "stroke-rose-500",
            )}
          />
        </svg>
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full",
            finished && "animate-pulse bg-rose-50 motion-reduce:animate-none",
          )}
        >
          <span
            className={cn(
              "text-6xl font-extrabold tracking-tight tabular-nums sm:text-7xl",
              finished ? "text-rose-600" : "text-foreground",
            )}
          >
            {formatTimer(remaining)}
          </span>
          <span className="h-5 text-sm font-bold text-muted-foreground">
            {finished ? "時間です！" : timer.status === "paused" ? "一時停止中" : ""}
          </span>
        </div>
      </div>

      {editable && (
        <div className="flex w-full flex-col items-center gap-3">
          <div className="flex flex-wrap justify-center gap-2">
            {TIMER_PRESETS_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onSetDuration(m * 60000)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
                  timer.durationMs === m * 60000
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {m}分
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
            <label className="flex items-center gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_TIMER_MINUTES}
                value={minutes}
                onChange={(e) => onSetDuration(clampInt(e.target.value, MAX_TIMER_MINUTES) * 60000 + seconds * 1000)}
                className="w-20 rounded-xl border border-border bg-card px-3 py-2 text-center text-base text-foreground tabular-nums"
              />
              分
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                value={seconds}
                onChange={(e) => onSetDuration(minutes * 60000 + clampInt(e.target.value, 59) * 1000)}
                className="w-20 rounded-xl border border-border bg-card px-3 py-2 text-center text-base text-foreground tabular-nums"
              />
              秒
            </label>
          </div>
        </div>
      )}

      <div className="flex w-full max-w-[360px] gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={onReset}
          disabled={timer.status === "idle"}
          className="h-12 flex-1 font-bold"
        >
          <RotateCcw className="size-[18px]" />
          リセット
        </Button>
        {finished ? (
          <Button size="lg" onClick={onReset} className="h-12 flex-1 bg-rose-500 font-bold hover:bg-rose-500/85">
            <BellOff className="size-[18px]" />
            止める
          </Button>
        ) : timer.status === "running" ? (
          <Button size="lg" onClick={onPause} className="h-12 flex-1 font-bold">
            <Pause className="size-[18px]" />
            一時停止
          </Button>
        ) : (
          <Button size="lg" onClick={onStart} disabled={timer.durationMs <= 0} className="h-12 flex-1 font-bold">
            <Play className="size-[18px]" />
            {timer.status === "paused" ? "再開" : "スタート"}
          </Button>
        )}
      </div>
    </div>
  );
}
