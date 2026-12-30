"use client";

import type { PointerEvent } from "react";
import { Brain, Heart, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { LIVES } from "@/app/play/[slug]/_games/oboeteTouch/constants";
import { useOboeteTouch } from "@/app/play/[slug]/_games/oboeteTouch/useOboeteTouch";

export function OboeteTouchGame(props: GameProps) {
  const { state, lit, start, touch } = useOboeteTouch(props);
  const { phase, size, pattern, found, missCell } = state;

  const message =
    phase === "prepare" || phase === "show"
      ? "おぼえて！"
      : phase === "input"
        ? `タッチ！ のこり ${pattern.length - found.length}`
        : phase === "clear"
          ? "クリア！"
          : phase === "miss"
            ? "ざんねん…もう一度"
            : phase === "over"
              ? "おしまい"
              : "スタートを押してね";

  const onCell = (cell: number) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    touch(cell);
  };

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-14rem))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-19rem))]">
      {/* 面・光る数・ライフ */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-extrabold text-violet-700 tabular-nums">
          {state.stage} 面
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-muted-foreground tabular-nums">
          <Brain size={16} className="text-violet-500" />
          {lit} 個
        </span>
        <span
          className={cn(
            "flex-1 truncate text-center text-sm font-extrabold",
            phase === "miss" || phase === "over"
              ? "text-rose-500"
              : phase === "clear"
                ? "text-emerald-600"
                : "text-violet-700",
          )}
        >
          {message}
        </span>
        <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`のこり ${state.lives}`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart key={i} size={16} className={i < state.lives ? "fill-rose-500 text-rose-500" : "text-slate-300"} />
          ))}
        </span>
      </div>

      {/* マス目。盤の高さはマス（正方形）の並びで決める。盤を aspect-square にしてマス目を高さ 100% にすると、iPhone の Safari で行が盤より高くなり下が切れた */}
      <div
        // 画面の確認（Playwright）で、光っているマスを読み取るための目印
        data-phase={phase}
        data-pattern={phase === "show" ? pattern.join(",") : ""}
        className="relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(120%_100%_at_50%_0%,#4c1d95_0%,#2e1065_70%,#1e0a46_100%)] p-3 shadow-[0_12px_32px_-14px_rgba(76,29,149,0.8)] ring-1 ring-violet-900"
      >
        <div
          key={missCell !== null ? `m${state.round}` : `r${state.round}`}
          className={cn(
            "grid w-full gap-[clamp(4px,1.6vw,10px)]",
            phase === "miss" && "animate-shake motion-reduce:animate-none",
          )}
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: size * size }, (_, cell) => {
            const inPattern = pattern.includes(cell);
            const isFound = found.includes(cell);
            const glowing = phase === "show" && inPattern;
            // ミス・終わりのとき、当てられなかったマスを見せる
            const reveal = (phase === "miss" || phase === "over") && inPattern && !isFound;
            const missed = missCell === cell && (phase === "miss" || phase === "over");
            return (
              <button
                key={cell}
                type="button"
                aria-label={`マス ${cell + 1}`}
                disabled={phase !== "input"}
                onPointerDown={onCell(cell)}
                className={cn(
                  "relative aspect-square w-full touch-manipulation rounded-[22%] transition-[background-color,box-shadow,scale] duration-150 select-none [-webkit-touch-callout:none]",
                  "bg-violet-950/70 shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)] ring-1 ring-violet-700/60",
                  phase === "input" && "cursor-pointer active:scale-95 active:bg-violet-800",
                  glowing &&
                    "bg-amber-300 shadow-[0_0_18px_4px_rgba(252,211,77,0.75),inset_0_-3px_0_rgba(180,83,9,0.35)] ring-amber-100",
                  isFound &&
                    "bg-emerald-400 shadow-[0_0_14px_2px_rgba(52,211,153,0.7),inset_0_-3px_0_rgba(4,120,87,0.4)] ring-emerald-100",
                  reveal && "bg-amber-300/20 outline-2 -outline-offset-2 outline-amber-300 outline-dashed",
                  missed && "bg-rose-500 shadow-[0_0_16px_3px_rgba(244,63,94,0.7)] ring-rose-200",
                )}
              />
            );
          })}
        </div>

        {phase === "clear" && (
          <span
            key={state.round}
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 animate-score-gain text-center text-4xl font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] motion-reduce:animate-none"
          >
            +{state.gained}
          </span>
        )}

        {phase === "prepare" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              key={state.round}
              className="animate-stage-banner rounded-full bg-amber-300 px-5 py-1.5 text-lg font-black text-violet-950 shadow-lg motion-reduce:animate-none"
            >
              {state.stage} 面 ・ {lit} 個おぼえて！
            </span>
          </div>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-violet-950/50 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
              <span className="text-lg font-extrabold">おぼえてタッチ</span>
              <span className="text-sm text-muted-foreground">
                光ったマスを覚えて、消えたら同じマスをタッチ。{LIVES}回ミスで終わり
              </span>
              <Button type="button" size="lg" className="w-full" onClick={start}>
                <Play className="size-4 fill-current" />
                スタート
              </Button>
            </div>
          </div>
        )}

        {phase === "over" && (
          <div
            aria-live="polite"
            className="absolute inset-0 z-20 flex animate-result-pop items-center justify-center p-4 motion-reduce:animate-none"
          >
            <div className="flex flex-col items-center gap-1.5 rounded-3xl bg-background/95 px-7 py-5 text-center shadow-2xl">
              <span className="text-2xl font-extrabold text-primary">おしまい</span>
              <span className="text-sm font-bold text-violet-700 tabular-nums">
                {state.best > 0 ? `いちばん多くて ${state.best} 個おぼえた` : "まずは3個から"}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{state.stage} 面まで</span>
              <span className="text-xl font-extrabold tabular-nums">{state.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
