"use client";

import { useRef, type CSSProperties } from "react";
import { Footprints, Sparkles } from "lucide-react";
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

// ドットの見た目。左上に光を入れて、ぷっくりした玉に見せる
const dotBackground = (color: string) =>
  `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.15) 32%, transparent 52%), radial-gradient(circle at 50% 120%, rgba(0,0,0,0.28), transparent 60%), ${color}`;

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
  const color = traceColor !== null ? DOT_COLORS[traceColor] : null;
  const looped = trace.loopAt !== null;
  const preview = clearedCells(board, trace);
  const over = phase === "over";
  const head = trace.cells.at(-1);
  const points = [...trace.cells, ...(looped ? [trace.loopAt!] : [])].map(center).join(" ");
  const warning = movesLeft <= 5 && !over;

  return (
    // 正方形の盤面と上下の表示が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」までにする
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-17rem))] min-w-[260px] flex-col gap-2.5 short:max-w-[min(100%,calc(100dvh-13rem))]">
      {/* 手数と消した数 */}
      <div className="flex w-full items-center gap-3 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5 text-sm font-bold whitespace-nowrap",
            warning ? "text-rose-600" : "text-foreground",
          )}
        >
          <Footprints size={16} />
          のこり
          <span
            key={movesLeft}
            className={cn(
              "inline-block min-w-[2ch] text-center text-xl leading-none font-extrabold tabular-nums",
              warning ? "text-rose-600" : "text-primary",
              phase === "playing" && "animate-tile-pop motion-reduce:animate-none",
            )}
          >
            {movesLeft}
          </span>
          手
        </span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 shadow-inner">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-[width] duration-300 ease-out",
              warning ? "from-rose-400 to-rose-600" : "from-sky-400 to-primary",
            )}
            style={{ width: `${(movesLeft / MOVES) * 100}%` }}
          />
        </div>
        <span className="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground">
          消した
          <span className="font-bold text-foreground tabular-nums">{cleared}</span> 個
        </span>
      </div>

      <div
        role="application"
        aria-label={`ドットつなぎの盤面（のこり ${movesLeft} 手）`}
        className="relative w-full touch-none rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#334155_0%,#1e293b_45%,#0f172a_100%)] p-2.5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-slate-900/80 transition-shadow duration-200 select-none [-webkit-touch-callout:none]"
        style={
          looped && color
            ? {
                boxShadow: `0 0 0 3px ${color}, 0 0 28px 2px ${color}99, 0 10px 30px -10px rgba(15,23,42,0.6)`,
              }
            : undefined
        }
        {...handlers}
      >
        {/* 上から落ちてくるドットが盤面の外に見えないよう上だけ切る（光や波紋は左右・下にはみ出してよい） */}
        <div ref={gridRef} className="relative isolate aspect-square w-full [clip-path:inset(-3%_-12%_-12%_-12%)]">
          {/* マスのくぼみ */}
          {board.map((_, cell) => (
            <div
              key={`well-${cell}`}
              aria-hidden
              className="pointer-events-none absolute flex items-center justify-center"
              style={cellStyle(cell)}
            >
              <div className="size-[30%] rounded-full bg-black/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5),0_1px_0_rgba(255,255,255,0.06)]" />
            </div>
          ))}

          {/* 輪にしたら、盤面をその色でうっすら染める */}
          {looped && color && (
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-1 animate-combo-glow rounded-2xl opacity-25 motion-reduce:animate-none"
              style={{ background: `radial-gradient(circle at 50% 50%, ${color}, transparent 75%)` }}
            />
          )}

          {/* なぞった線。外側のぼかした光・芯・細いハイライトの3本を重ねる */}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${COLS} ${ROWS}`}>
            {trace.cells.length > 1 && color && (
              <>
                <polyline
                  points={points}
                  fill="none"
                  stroke={color}
                  strokeOpacity={0.35}
                  strokeWidth={0.42}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ filter: "blur(0.08px)" }}
                />
                <polyline
                  points={points}
                  fill="none"
                  stroke={color}
                  strokeWidth={0.17}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={points}
                  fill="none"
                  stroke="white"
                  strokeOpacity={0.55}
                  strokeWidth={0.04}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>

          {board.map((dot, cell) => {
            const inTrace = traced.has(cell);
            const lit = inTrace || (looped && dot.color === traceColor);
            const dimmed = traceColor !== null && dot.color !== traceColor;
            const c = DOT_COLORS[dot.color];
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
                    "size-[58%] rounded-full transition-[transform,opacity,filter] duration-150 ease-out",
                    lit && "scale-[1.22]",
                    dimmed && "brightness-[0.55] saturate-[0.55]",
                  )}
                >
                  <div
                    className={cn(
                      "size-full rounded-full",
                      looped && lit && "animate-dot-throb motion-reduce:animate-none",
                    )}
                    style={{
                      background: dotBackground(c),
                      boxShadow: lit
                        ? `0 0 0 2px rgba(255,255,255,0.85), 0 0 14px 3px ${c}, inset 0 -3px 0 rgba(0,0,0,0.18)`
                        : "0 3px 5px rgba(0,0,0,0.45), inset 0 -3px 0 rgba(0,0,0,0.18)",
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* 線の先のドットから波紋を広げる（つなぐたびにやり直す） */}
          {head !== undefined && color && !looped && (
            <div
              key={`ripple-${trace.cells.length}-${head}`}
              aria-hidden
              className="pointer-events-none absolute z-10 flex items-center justify-center motion-reduce:hidden"
              style={cellStyle(head)}
            >
              <div className="size-[58%] animate-dot-ripple rounded-full border-2" style={{ borderColor: color }} />
            </div>
          )}

          {vanish?.dots.map(({ cell, color: v }) => (
            <div
              key={`vanish-${vanish.key}-${cell}`}
              aria-hidden
              className="pointer-events-none absolute z-10 flex items-center justify-center motion-reduce:hidden"
              style={cellStyle(cell)}
            >
              <div
                className="absolute size-[58%] animate-dot-burst rounded-full border-[3px]"
                style={{ borderColor: DOT_COLORS[v], boxShadow: `0 0 12px ${DOT_COLORS[v]}` }}
              />
              <div
                className="size-[58%] animate-gem-clear rounded-full"
                style={{ background: dotBackground(DOT_COLORS[v]) }}
              />
            </div>
          ))}

          {/* 輪で消したときは、その色で盤面を一瞬光らせる */}
          {vanish?.loop && (
            <div
              key={`flash-${vanish.key}`}
              aria-hidden
              className="pointer-events-none absolute -inset-2.5 z-10 animate-flash rounded-3xl motion-reduce:hidden"
              style={{ background: `radial-gradient(circle, ${DOT_COLORS[vanish.dots[0].color]}88, transparent 70%)` }}
            />
          )}

          {vanish && (
            <span
              key={`points-${vanish.key}`}
              aria-hidden
              className={cn(
                "pointer-events-none absolute z-20 flex -translate-x-1/2 animate-clear-score items-center gap-1 font-extrabold whitespace-nowrap text-white",
                vanish.loop ? "text-2xl" : "text-xl",
              )}
              style={{
                left: vanish.loop ? "50%" : `${((vanish.dots[0].cell % COLS) + 0.5) * (100 / COLS)}%`,
                top: vanish.loop ? "40%" : `${Math.floor(vanish.dots[0].cell / COLS) * (100 / ROWS)}%`,
                textShadow: `0 0 10px ${DOT_COLORS[vanish.dots[0].color]}, 0 2px 3px rgba(0,0,0,0.6)`,
              }}
            >
              {vanish.loop && <Sparkles size={22} className="fill-white" />}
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
            <span className="rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-slate-900 shadow-lg ring-1 ring-black/5">
              つなげるところがないので並べ替えました
            </span>
          </div>
        )}

        {over && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-3xl bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-8 py-5 text-center shadow-2xl ring-1 ring-black/5 motion-reduce:animate-none">
              <span className="flex gap-1" aria-hidden>
                {DOT_COLORS.map((c) => (
                  <span key={c} className="size-2.5 rounded-full" style={{ background: dotBackground(c) }} />
                ))}
              </span>
              <span className="text-2xl font-extrabold text-primary">おしまい</span>
              <span className="text-sm text-muted-foreground">
                消した数 <span className="font-bold text-foreground">{cleared}</span> 個
              </span>
              <span className="text-xl font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      {/* いまの状態の案内。なぞっている間は、その色の玉を添える */}
      <div className="flex min-h-8 justify-center" aria-live="polite">
        {!over && (
          <p
            className={cn(
              "flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-bold tabular-nums transition-colors",
              preview.length >= 2 && color
                ? "bg-card text-foreground shadow-sm ring-1 ring-slate-200"
                : "text-muted-foreground",
            )}
          >
            {preview.length >= 2 && traceColor !== null && color ? (
              <>
                <span className="size-3 rounded-full" style={{ background: dotBackground(color) }} aria-hidden />
                {looped ? (
                  <>
                    輪にした！ {DOT_COLOR_NAMES[traceColor]}を全部消す
                    <span className="text-primary">+{pointsFor(preview.length)}</span>
                  </>
                ) : (
                  <>
                    {preview.length} 個つないだ
                    <span className="text-primary">+{pointsFor(preview.length)}</span>
                  </>
                )}
              </>
            ) : phase === "ready" ? (
              "同じ色のドットを、たて・よこになぞってつなごう"
            ) : (
              "輪にして閉じると、その色が全部消える"
            )}
          </p>
        )}
      </div>
    </div>
  );
}
