"use client";

import { useRef, type CSSProperties } from "react";
import { Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useKeyboardDirection } from "@/app/play/[slug]/_games/useDirectionControls";
import { useGridTrace } from "@/app/play/[slug]/_games/useGridTrace";
import { WARNING_SECONDS } from "@/app/play/[slug]/_games/oneStroke/constants";
import { timeBonus } from "@/app/play/[slug]/_games/oneStroke/logic";
import { stageAt } from "@/app/play/[slug]/_games/oneStroke/stages";
import { useOneStroke } from "@/app/play/[slug]/_games/oneStroke/useOneStroke";

// 線の色（Tailwind の blue-600 / amber-400）
const LINE_COLOR = "#2563eb";
const CLEAR_LINE_COLOR = "#fbbf24";

export function OneStrokeGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const {
    stage,
    puzzle,
    path,
    phase,
    remainingMs,
    timeLimitMs,
    clearResult,
    handleStart,
    handleEnter,
    handleEnd,
    handleDirection,
  } = useOneStroke(props);
  const { rows, cols } = puzzle;
  const traceHandlers = useGridTrace({
    rows,
    cols,
    targetRef: gridRef,
    onStart: handleStart,
    onEnter: handleEnter,
    onEnd: handleEnd,
  });
  useKeyboardDirection(handleDirection);

  const visited = new Set(path);
  const over = phase === "over";
  const cleared = phase === "cleared";
  const lineColor = cleared ? CLEAR_LINE_COLOR : LINE_COLOR;
  const center = (index: number) => `${(index % cols) + 0.5},${Math.floor(index / cols) + 0.5}`;
  const end = path[path.length - 1];
  const seconds = Math.ceil(remainingMs / 1000);
  const ratio = remainingMs / timeLimitMs;
  const warning = seconds <= WARNING_SECONDS;

  return (
    // 盤面の縦横比が変わるので、全体が画面の高さに収まるよう、幅を「(画面の高さ − ヘッダーなど) × 列 / 行」までにする。
    // 小さい盤面が大きくなりすぎないよう、1マス 4.5rem までにする
    <div
      className="mx-auto flex w-full min-w-[260px] flex-col gap-2"
      style={{ maxWidth: `min(calc((100dvh - 20rem) * ${cols} / ${rows}), ${cols * 4.5}rem)` }}
    >
      <div className="flex w-full items-center justify-between gap-2 text-sm font-bold tabular-nums">
        <div className="flex items-baseline gap-2">
          <span className="text-primary">STAGE {stage}</span>
          <span className="text-xs text-muted-foreground">{stageAt(stage).name}</span>
        </div>
        <span
          className={cn("flex items-center gap-1", warning ? "text-rose-600" : "text-foreground")}
          role="group"
          aria-label="残り時間"
        >
          <Timer size={15} />
          {seconds}
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-100 ease-linear",
            warning ? "bg-rose-500" : ratio < 0.4 ? "bg-amber-400" : "bg-primary",
          )}
          style={{ width: `${Math.max(0, ratio) * 100}%` }}
        />
      </div>

      <div
        role="application"
        aria-label={`ひとふで書きの盤面（STAGE ${stage}、${path.length} / ${puzzle.openCount} マス）`}
        className={cn(
          "relative w-full touch-none rounded-2xl bg-slate-300 p-1.5 select-none [-webkit-touch-callout:none]",
          over && "pointer-events-none animate-shake motion-reduce:animate-none",
        )}
        {...traceHandlers}
      >
        {/* 線をマスの中心どうしで結べるよう、マスのすき間はマスの内側の余白で作る */}
        <div
          ref={gridRef}
          className="relative grid w-full"
          style={
            {
              aspectRatio: `${cols} / ${rows}`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            } as CSSProperties
          }
        >
          {puzzle.walls.map((wall, index) => (
            <div key={index} className="p-[3px]">
              <div
                className={cn(
                  "size-full rounded-[18%] transition-colors duration-150",
                  wall
                    ? "bg-slate-500 shadow-[inset_0_-3px_0_rgba(15,23,42,0.35)]"
                    : visited.has(index)
                      ? cleared
                        ? "bg-amber-100"
                        : "bg-sky-100"
                      : "bg-slate-50 shadow-[inset_0_-3px_0_rgba(148,163,184,0.4)]",
                )}
              />
            </div>
          ))}

          <svg
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 size-full",
              cleared && "animate-special-glow motion-reduce:animate-none",
            )}
            viewBox={`0 0 ${cols} ${rows}`}
          >
            {path.length > 1 && (
              <polyline
                points={path.map(center).join(" ")}
                fill="none"
                stroke={lineColor}
                strokeWidth={0.28}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <circle
              cx={(puzzle.start % cols) + 0.5}
              cy={Math.floor(puzzle.start / cols) + 0.5}
              r={0.26}
              fill={lineColor}
              className={cn(phase === "ready" && "animate-pulse")}
            />
            {path.length > 1 && (
              <circle
                cx={(end % cols) + 0.5}
                cy={Math.floor(end / cols) + 0.5}
                r={0.2}
                fill="white"
                stroke={lineColor}
                strokeWidth={0.09}
              />
            )}
          </svg>
        </div>

        {/* ステージ到達の演出。表示して消える */}
        {stage > 1 && (
          <div
            key={stage}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <span className="text-lg font-extrabold tracking-[0.3em] text-primary drop-shadow">STAGE {stage}</span>
            <span className="text-4xl font-extrabold text-foreground drop-shadow-[0_2px_6px_rgba(255,255,255,0.9)]">
              {stageAt(stage).name}
            </span>
          </div>
        )}

        {clearResult && (
          <div aria-live="polite" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-1 rounded-2xl bg-foreground/80 px-6 py-4 text-background shadow-lg">
              <span className="text-2xl font-extrabold tracking-widest">CLEAR!</span>
              <span className="text-sm font-bold tabular-nums">クリア +{clearResult.clear}</span>
              <span className="text-sm font-bold tabular-nums">タイムボーナス +{clearResult.time}</span>
            </div>
          </div>
        )}

        {over && (
          <div aria-live="polite" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-2xl bg-rose-600/90 px-6 py-3 text-2xl font-extrabold tracking-widest text-white shadow-lg">
              TIME UP
            </span>
          </div>
        )}

        {phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              青い ● からなぞってスタート
            </p>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground tabular-nums">
        {path.length} / {puzzle.openCount} マス ・ 今クリアすると タイムボーナス{" "}
        <span className="text-primary">+{timeBonus(remainingMs)}</span>
      </p>
    </div>
  );
}
