"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HURRY_SECONDS, TIME_MAX } from "@/app/play/[slug]/_games/kotobaSagashi/constants";
import { snapLine, type Cell } from "@/app/play/[slug]/_games/kotobaSagashi/logic";
import { playTrace } from "@/app/play/[slug]/_games/kotobaSagashi/sounds";
import { useKotobaSagashi } from "@/app/play/[slug]/_games/kotobaSagashi/useKotobaSagashi";

// 見つけた言葉の線の色（一覧の言葉の順）
const COLORS = ["#f97316", "#22c55e", "#3b82f6", "#ec4899", "#a855f7", "#eab308", "#14b8a6", "#ef4444"];

export function KotobaSagashiGame(props: GameProps) {
  const { phase, view, timeLeft, feedback, bonus, start, select } = useKotobaSagashi(props);
  const { board, found, stage } = view;
  const size = board.size;
  const gridRef = useRef<HTMLDivElement>(null);
  // なぞっている線（始まりと今の終わり）
  const [trace, setTrace] = useState<{ start: Cell; end: Cell; pointer: number } | null>(null);

  const active = phase === "playing" && !props.paused;
  const seconds = Math.ceil(timeLeft / 1000);
  const hurry = phase === "playing" && seconds <= HURRY_SECONDS;

  // 画面の位置から、マス目の行・列（小数。マスの中心が整数）
  const position = (event: PointerEvent<HTMLDivElement>) => {
    const rect = gridRef.current!.getBoundingClientRect();
    return {
      row: ((event.clientY - rect.top) / rect.height) * size - 0.5,
      col: ((event.clientX - rect.left) / rect.width) * size - 0.5,
    };
  };
  const clampCell = (value: number) => Math.min(size - 1, Math.max(0, Math.round(value)));

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!active || trace) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const { row, col } = position(event);
    const cell = { row: clampCell(row), col: clampCell(col) };
    playTrace(0);
    setTrace({ start: cell, end: cell, pointer: event.pointerId });
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!trace || event.pointerId !== trace.pointer) return;
    const { row, col } = position(event);
    const end = snapLine(trace.start, row, col, size);
    if (end.row !== trace.end.row || end.col !== trace.end.col) {
      playTrace(Math.max(Math.abs(end.row - trace.start.row), Math.abs(end.col - trace.start.col)));
      setTrace({ ...trace, end });
    }
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!trace || event.pointerId !== trace.pointer) return;
    setTrace(null);
    select(trace.start, trace.end);
  };
  const onCancel = () => setTrace(null);

  const line = (from: Cell, to: Cell) => ({
    x1: from.col + 0.5,
    y1: from.row + 0.5,
    x2: to.col + 0.5,
    y2: to.row + 0.5,
  });
  const placedIndex = (word: string) => board.words.findIndex((placed) => placed.word === word);

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-17rem))] min-w-[280px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-22rem))]">
      {/* 持ち時間・面・お題 */}
      <div className="relative flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <Timer size={18} className={hurry ? "text-rose-500" : "text-orange-500"} />
        <span
          className={cn("w-7 shrink-0 text-lg font-black tabular-nums", hurry ? "text-rose-500" : "text-foreground")}
        >
          {seconds}
        </span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" role="img" aria-label="持ち時間">
          <span
            className={cn(
              "block h-full rounded-full transition-[width] duration-300",
              hurry ? "bg-rose-500" : "bg-orange-400",
            )}
            style={{ width: `${(timeLeft / (TIME_MAX * 1000)) * 100}%` }}
          />
        </span>
        <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-extrabold text-orange-700 tabular-nums">
          {stage} 面
        </span>
        {bonus && phase !== "ready" && (
          <span
            key={bonus.id}
            className="pointer-events-none absolute -top-3 left-8 animate-score-gain text-sm font-black text-emerald-600 motion-reduce:animate-none"
          >
            +{bonus.seconds}秒
          </span>
        )}
      </div>

      {/* マス目 */}
      <div className="relative w-full rounded-3xl bg-[#fff7e6] p-2 shadow-[0_10px_28px_-14px_rgba(154,52,18,0.55)] ring-1 ring-orange-200 sm:p-3">
        <div
          ref={gridRef}
          // 画面の確認（Playwright）で、今の段階を読み取るための目印
          data-phase={phase}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
          className="relative grid w-full touch-none select-none [container-type:inline-size] [-webkit-touch-callout:none]"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.letters.flatMap((row, r) =>
            row.map((letter, c) => (
              <span
                key={`${stage}-${r}-${c}`}
                data-cell={`${r},${c}`}
                className={cn(
                  "flex aspect-square w-full items-center justify-center font-black text-slate-800",
                  (r + c) % 2 === 0 ? "bg-orange-50/0" : "bg-orange-100/40",
                  // 一時停止の間は文字を見せない（止めて探し放題にならないように）
                  props.paused && "text-transparent",
                )}
                style={{ fontSize: `${52 / size}cqw` }}
              >
                {letter}
              </span>
            )),
          )}
          <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${size} ${size}`} aria-hidden>
            {found.map((word) => {
              const index = placedIndex(word);
              const placed = board.words[index];
              if (!placed) return null;
              return (
                <line
                  key={word}
                  {...line(placed.start, placed.end)}
                  stroke={COLORS[index % COLORS.length]}
                  strokeOpacity={0.4}
                  strokeWidth={0.74}
                  strokeLinecap="round"
                />
              );
            })}
            {feedback?.type === "miss" && (
              <line
                key={feedback.id}
                {...line(feedback.start, feedback.end)}
                className="animate-flash motion-reduce:animate-none"
                stroke="#f43f5e"
                strokeOpacity={0.55}
                strokeWidth={0.74}
                strokeLinecap="round"
              />
            )}
            {trace && (
              <line
                {...line(trace.start, trace.end)}
                stroke="#8b5cf6"
                strokeOpacity={0.4}
                strokeWidth={0.8}
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>

        {feedback?.type === "found" && phase !== "ready" && (
          <span
            key={feedback.id}
            className="pointer-events-none absolute top-2 right-4 animate-score-gain text-xl font-black text-emerald-600 drop-shadow-[0_1px_0_white] motion-reduce:animate-none"
          >
            +{feedback.points}
          </span>
        )}

        {phase === "clear" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="animate-stage-banner rounded-full bg-orange-500 px-5 py-2 text-lg font-black text-white shadow-lg motion-reduce:animate-none">
              クリア！ 次は {stage + 1} 面
            </span>
          </div>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-orange-950/40 p-4 backdrop-blur-[3px]">
            <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
              <span className="text-lg font-extrabold">ことばさがし</span>
              <span className="text-sm text-muted-foreground">
                かくれた言葉を、最初の文字から最後の文字までなぞって見つけよう。見つけると時間がのびる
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
            className="absolute inset-0 z-20 flex animate-result-pop items-center justify-center rounded-3xl bg-orange-950/30 p-4 motion-reduce:animate-none"
          >
            <div className="flex flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center shadow-2xl">
              <span className="text-2xl font-extrabold text-primary">時間切れ！</span>
              <span className="text-sm font-bold text-orange-700 tabular-nums">
                {stage} 面まで ・ {view.wordsFound} 個見つけた
              </span>
              <span className="text-xl font-extrabold tabular-nums">{view.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      {/* お題とさがす言葉 */}
      <p className="text-center text-sm font-extrabold text-orange-700">
        お題: <span className="text-base text-slate-800">{board.theme}</span>
      </p>
      <ul className="flex flex-wrap justify-center gap-1.5" aria-label="さがす言葉">
        {board.words.map((placed, index) => {
          const done = found.includes(placed.word);
          return (
            <li
              key={`${stage}-${placed.word}`}
              data-word={placed.word}
              data-found={done ? "true" : "false"}
              className={cn(
                "rounded-full px-2.5 py-1 text-sm font-extrabold ring-1 transition-colors",
                done ? "text-white line-through ring-transparent" : "bg-white text-slate-700 ring-slate-200",
              )}
              style={done ? { backgroundColor: COLORS[index % COLORS.length] } : undefined}
            >
              {placed.word}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
