"use client";

import { useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridTrace } from "@/app/play/[slug]/_games/useGridTrace";
import { COLS, DOT_COLORS, DOT_COLOR_NAMES, MOVES, ROWS } from "@/app/play/[slug]/_games/dotConnect/constants";
import { clearedCells, pointsFor } from "@/app/play/[slug]/_games/dotConnect/logic";
import { useDotConnect } from "@/app/play/[slug]/_games/dotConnect/useDotConnect";

// マスの位置（盤面に対する割合）
const cellStyle = (cell: number): CSSProperties => ({
  left: `${((cell % COLS) / COLS) * 100}%`,
  top: `${(Math.floor(cell / COLS) / ROWS) * 100}%`,
  width: `${100 / COLS}%`,
  height: `${100 / ROWS}%`,
});
const center = (cell: number) => `${(cell % COLS) + 0.5},${Math.floor(cell / COLS) + 0.5}`;

export function DotConnectGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const {
    board,
    trace,
    phase,
    movesLeft,
    score,
    cleared,
    moveKey,
    vanish,
    shuffleKey,
    handleStart,
    handleEnter,
    handleEnd,
  } = useDotConnect(props);
  const handlers = useGridTrace({
    rows: ROWS,
    cols: COLS,
    targetRef: gridRef,
    onStart: handleStart,
    onEnter: handleEnter,
    onEnd: handleEnd,
  });

  const traced = new Set(trace.cells);
  const traceColor = trace.cells.length > 0 ? board[trace.cells[0]].color : null;
  const looped = trace.loopAt !== null;
  const preview = clearedCells(board, trace);
  const over = phase === "over";
  const points = [...trace.cells, ...(looped ? [trace.loopAt!] : [])].map(center).join(" ");

  return (
    // 正方形の盤面と上下の表示が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」までにする
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-17rem))] min-w-[260px] flex-col gap-2 short:max-w-[min(100%,calc(100dvh-13rem))]">
      <div className="flex w-full items-center gap-3 text-sm whitespace-nowrap">
        <span className="font-bold">
          のこり <span className="text-lg text-primary tabular-nums">{movesLeft}</span> 手
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-200",
              movesLeft <= 5 ? "bg-rose-500" : "bg-primary",
            )}
            style={{ width: `${(movesLeft / MOVES) * 100}%` }}
          />
        </div>
        <span className="text-muted-foreground">
          消した <span className="font-bold text-foreground tabular-nums">{cleared}</span> 個
        </span>
      </div>

      <div
        role="application"
        aria-label={`ドットつなぎの盤面（のこり ${movesLeft} 手）`}
        className="relative w-full touch-none rounded-2xl bg-slate-50 p-2 shadow-inner ring-4 ring-slate-200 transition-shadow select-none [-webkit-touch-callout:none]"
        style={looped && traceColor !== null ? { boxShadow: `0 0 0 4px ${DOT_COLORS[traceColor]}` } : undefined}
        {...handlers}
      >
        <div ref={gridRef} className="relative isolate aspect-square w-full overflow-hidden">
          {/* 輪にしたら、盤面をその色でうっすら染める */}
          {looped && traceColor !== null && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl opacity-15"
              style={{ background: DOT_COLORS[traceColor] }}
            />
          )}

          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${COLS} ${ROWS}`}>
            {trace.cells.length > 1 && traceColor !== null && (
              <polyline
                points={points}
                fill="none"
                stroke={DOT_COLORS[traceColor]}
                strokeWidth={0.16}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {board.map((dot, cell) => {
            const selected = traced.has(cell) || (looped && dot.color === traceColor);
            return (
              <div
                // 落ちてきたドットは、手ごとに作り直して落ちる演出をやり直す
                key={dot.drop > 0 ? `${dot.id}-${moveKey}` : dot.id}
                // 画面の確認（Playwright）で盤面を読み取るための目印
                data-cell={cell}
                data-color={dot.color}
                className={cn(
                  "pointer-events-none absolute flex items-center justify-center",
                  dot.drop > 0 && "animate-gem-drop motion-reduce:animate-none",
                )}
                style={{ ...cellStyle(cell), "--drop": dot.drop } as CSSProperties}
              >
                <div
                  className={cn(
                    "size-[56%] rounded-full shadow-[inset_0_-3px_0_rgba(0,0,0,0.18)] transition-transform duration-100",
                    selected && "scale-125",
                  )}
                  style={{ background: DOT_COLORS[dot.color] }}
                />
              </div>
            );
          })}

          {vanish?.dots.map(({ cell, color }) => (
            <div
              key={`vanish-${vanish.key}-${cell}`}
              aria-hidden
              className="pointer-events-none absolute z-10 flex animate-gem-clear items-center justify-center motion-reduce:hidden"
              style={cellStyle(cell)}
            >
              <div className="size-[56%] rounded-full" style={{ background: DOT_COLORS[color] }} />
            </div>
          ))}

          {vanish && (
            <span
              key={`points-${vanish.key}`}
              aria-hidden
              className="pointer-events-none absolute z-20 -translate-x-1/2 animate-score-gain text-xl font-extrabold whitespace-nowrap text-foreground drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
              style={{
                left: `${((vanish.dots[0].cell % COLS) + 0.5) * (100 / COLS)}%`,
                top: `${Math.floor(vanish.dots[0].cell / COLS) * (100 / ROWS)}%`,
              }}
            >
              {vanish.loop ? "全部消し！ " : ""}+{vanish.points}
            </span>
          )}
        </div>

        {shuffleKey > 0 && (
          <div
            key={shuffleKey}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-30 flex animate-stage-banner items-center justify-center motion-reduce:hidden"
          >
            <span className="rounded-full bg-foreground/80 px-4 py-2 text-sm font-bold text-background shadow-lg">
              つなげるところがないので並べ替えました
            </span>
          </div>
        )}

        {over && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-background px-6 py-4 text-center shadow-xl motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">おしまい</span>
              <span className="text-sm text-muted-foreground">
                消した数 <span className="font-bold text-foreground">{cleared}</span> 個
              </span>
              <span className="text-lg font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      <p className="min-h-5 text-center text-sm font-bold text-muted-foreground tabular-nums" aria-live="polite">
        {over ? (
          ""
        ) : preview.length >= 2 && traceColor !== null ? (
          looped ? (
            <>
              輪にした！ {DOT_COLOR_NAMES[traceColor]}を全部消す{" "}
              <span className="text-primary">+{pointsFor(preview.length)}</span>
            </>
          ) : (
            <>
              {preview.length} 個つないだ <span className="text-primary">+{pointsFor(preview.length)}</span>
            </>
          )
        ) : phase === "ready" ? (
          "同じ色のドットを、たて・よこになぞってつなごう"
        ) : (
          "輪にして閉じると、その色が全部消える"
        )}
      </p>
    </div>
  );
}
