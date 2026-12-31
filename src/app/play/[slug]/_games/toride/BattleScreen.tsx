"use client";

import { Coins, FastForward, Heart, Map as MapIcon, Pause, Play, RotateCcw, Star } from "lucide-react";
import { useRef, useSyncExternalStore, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { Confetti } from "@/app/play/[slug]/_games/Confetti";
import { BattlePanel } from "@/app/play/[slug]/_games/toride/BattlePanel";
import { COLS, DIFFICULTIES, ROWS, type DifficultyKey } from "@/app/play/[slug]/_games/toride/constants";
import type { Snapshot } from "@/app/play/[slug]/_games/toride/logic";
import { STAR_RULE } from "@/app/play/[slug]/_games/toride/progress";
import { STAGES, type Stage } from "@/app/play/[slug]/_games/toride/stages";
import type { UpgradeLevels } from "@/app/play/[slug]/_games/toride/upgrades";
import { useBattle } from "@/app/play/[slug]/_games/toride/useBattle";

const LANDSCAPE = "(orientation: landscape)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(LANDSCAPE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const isLandscape = () => window.matchMedia(LANDSCAPE).matches;

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className="flex" role="img" aria-label={`★${count}`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-4",
            className,
            n <= count ? "fill-amber-400 text-amber-500" : "fill-slate-200 text-slate-300",
          )}
        />
      ))}
    </span>
  );
}

type BattleScreenProps = {
  stage: Stage;
  difficulty: DifficultyKey;
  upgrades: UpgradeLevels;
  snapshot: Snapshot | null;
  paused: boolean;
  onSave: (snapshot: Snapshot | null) => void;
  onWon: (stars: number) => void;
  onRetry: () => void;
  onMap: () => void;
  onNext: (() => void) | null;
};

const HUD_BUTTON =
  "flex h-9 min-w-11 cursor-pointer touch-manipulation items-center justify-center gap-0.5 rounded-xl px-1.5 text-sm font-extrabold whitespace-nowrap outline-offset-2 focus-visible:outline-3 focus-visible:outline-sky-500 active:scale-95";

export function BattleScreen(props: BattleScreenProps) {
  const { stage, difficulty, onRetry, onMap, onNext } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const swap = useSyncExternalStore(subscribe, isLandscape, () => false);
  const controls = useBattle(canvasRef, { ...props, swap });
  const { view, select, toggleHold, cycleSpeed } = controls;

  const handleClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - rect.left) / rect.width;
    const down = (event.clientY - rect.top) / rect.height;
    const x = Math.floor((swap ? down : across) * COLS);
    const y = Math.floor((swap ? across : down) * ROWS);
    if (x >= 0 && y >= 0 && x < COLS && y < ROWS) select(x, y);
  };

  return (
    // 縦長の画面では盤の下に、横長の画面では盤の右に、情報と操作の欄を置く。--rest は盤のほかに必要な高さ
    <div
      data-testid="toride-battle"
      data-wave={view.wave}
      data-result={view.result ?? ""}
      className="mx-auto flex w-full flex-col items-center gap-2 select-none [--rest:18.5rem] max-sm:-mx-2 max-sm:w-auto short:-my-1.5 short:[--rest:14.5rem] landscape:flex-row landscape:items-stretch landscape:justify-center landscape:[--rest:10.5rem] landscape:short:[--rest:7.25rem]"
    >
      <div className="relative isolate aspect-[9/11] w-[min(100%,calc((100dvh_-_var(--rest))*9/11))] min-w-[270px] overflow-hidden rounded-2xl ring-1 ring-slate-300 landscape:aspect-[11/9] landscape:w-[min(calc(100%_-_15.5rem),calc((100dvh_-_var(--rest))*11/9))] landscape:shrink-0">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${stage.name}の戦場`}
          data-testid="toride-board"
          onClick={handleClick}
          className="absolute inset-0 size-full cursor-pointer touch-manipulation [-webkit-touch-callout:none]"
        />
        {/* はじめての人向けの案内。1つ置くと消える */}
        {view.towers === 0 && view.wave === 0 && !view.selected && (
          <span className="pointer-events-none absolute inset-x-0 top-[36%] flex justify-center">
            <span className="animate-bounce rounded-full bg-slate-900/85 px-4 py-2 text-sm font-bold text-white shadow-lg motion-reduce:animate-none">
              草のマスを押して砦を置こう
            </span>
          </span>
        )}
        {view.hold && !view.result && (
          <span className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-bold text-white">
              作戦タイム（止まったまま砦を置けます）
            </span>
          </span>
        )}
        {view.wave > (props.snapshot?.wave ?? 0) && !view.result && (
          <span
            key={view.wave}
            className="pointer-events-none absolute inset-0 flex animate-stage-banner items-center justify-center motion-reduce:hidden"
          >
            <span className="rounded-full bg-slate-900/70 px-6 py-2 text-2xl font-black text-white">
              {view.wave === stage.waves.length ? "最後の波！" : `第${view.wave}波`}
            </span>
          </span>
        )}
        {view.result && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/45 p-3">
            {view.result === "won" && <Confetti count={60} />}
            <div
              aria-live="polite"
              className="relative flex w-full max-w-72 animate-result-pop flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-5 text-center shadow-2xl motion-reduce:animate-none landscape:short:gap-1.5 landscape:short:py-3"
            >
              <span
                className={cn("text-2xl font-extrabold", view.result === "won" ? "text-amber-600" : "text-slate-800")}
              >
                {view.result === "won" ? "守りきった！" : "城が落ちた…"}
              </span>
              {view.result === "won" ? (
                <>
                  <Stars count={view.stars} className="size-9" />
                  <span className="text-xs text-muted-foreground">
                    失ったライフ {view.lost}
                    <br />
                    {STAR_RULE}
                  </span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {view.wave} / {stage.waves.length} 波まで守った
                  <br />
                  {stage.hint}
                </span>
              )}
              <div className="flex w-full flex-col gap-2">
                {view.result === "won" && onNext && (
                  <button type="button" onClick={onNext} className={cn(HUD_BUTTON, "h-11 bg-blue-600 text-white")}>
                    次のステージへ
                    <Play className="size-4" fill="currentColor" />
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onRetry}
                    className={cn(HUD_BUTTON, "h-11 border border-slate-300 bg-white")}
                  >
                    <RotateCcw className="size-4" />
                    もう一度
                  </button>
                  <button
                    type="button"
                    onClick={onMap}
                    className={cn(HUD_BUTTON, "h-11 border border-slate-300 bg-white")}
                  >
                    <MapIcon className="size-4" />
                    地図・強化
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="contents landscape:flex landscape:w-60 landscape:shrink-0 landscape:flex-col landscape:gap-2">
        <div className="flex w-full items-center gap-2 landscape:flex-wrap">
          <span
            className="flex items-center gap-1 text-base font-extrabold text-slate-900 tabular-nums"
            aria-label={`ライフ ${view.lives}`}
          >
            <Heart className="size-5 fill-rose-500 text-rose-500" />
            <span data-testid="toride-lives">{view.lives}</span>
          </span>
          <span
            className="flex items-center gap-1 text-base font-extrabold text-slate-900 tabular-nums"
            aria-label={`お金 ${view.gold}`}
          >
            <Coins className="size-5 text-amber-500" />
            <span data-testid="toride-gold">{view.gold}</span>
          </span>
          <span className="flex flex-1 flex-col text-xs leading-tight font-bold whitespace-nowrap text-slate-600 tabular-nums">
            <span>
              波 {view.wave}/{stage.waves.length}
            </span>
            <span className="landscape:short:hidden">{DIFFICULTIES.find(({ key }) => key === difficulty)?.label}</span>
          </span>
          <span className="flex gap-1.5 landscape:w-full">
            <button
              type="button"
              data-testid="toride-hold"
              onClick={toggleHold}
              aria-pressed={view.hold}
              aria-label="作戦タイム"
              className={cn(
                HUD_BUTTON,
                "landscape:flex-1",
                view.hold ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-800",
              )}
            >
              {view.hold ? (
                <Play className="size-4" fill="currentColor" />
              ) : (
                <Pause className="size-4" fill="currentColor" />
              )}
            </button>
            <button
              type="button"
              data-testid="toride-speed"
              onClick={cycleSpeed}
              aria-label={`速さ ${view.speed}倍`}
              className={cn(
                HUD_BUTTON,
                "bg-slate-200 text-slate-800 landscape:flex-1",
                view.speed > 1 && "bg-amber-300",
              )}
            >
              <FastForward className="size-4" fill="currentColor" />
              {view.speed}倍
            </button>
            <button
              type="button"
              onClick={onMap}
              aria-label="地図へ戻る"
              className={cn(HUD_BUTTON, "bg-slate-200 text-slate-800 landscape:flex-1")}
            >
              <MapIcon className="size-4" />
            </button>
          </span>
        </div>
        <div className="w-full landscape:flex landscape:min-h-0 landscape:flex-1 landscape:flex-col">
          <BattlePanel stage={stage} controls={controls} />
        </div>
      </div>
    </div>
  );
}

export const nextStageOf = (stage: Stage): Stage | null => STAGES[STAGES.indexOf(stage) + 1] ?? null;
