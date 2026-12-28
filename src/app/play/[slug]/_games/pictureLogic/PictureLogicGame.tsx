"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { Brush, X } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridTrace } from "@/app/play/[slug]/_games/useGridTrace";
import {
  BASE_POINTS,
  MISTAKE_PENALTY_SECONDS,
  PALETTE,
  PICTURE_BACKGROUND,
  SIZES,
} from "@/app/play/[slug]/_games/pictureLogic/constants";
import {
  CROSS,
  FILLED,
  WRONG,
  colCells,
  isLineDone,
  rowCells,
  type Mark,
  type Puzzle,
} from "@/app/play/[slug]/_games/pictureLogic/logic";
import { usePictureLogic } from "@/app/play/[slug]/_games/pictureLogic/usePictureLogic";

const MARK_LABELS: Record<Mark, string> = { 0: "空き", 1: "塗った", 2: "×印", 3: "塗り間違い" };

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// はじめて遊ぶ人向けの、数字の読み方の例
function HintExample() {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-muted px-4 py-3 short:py-2">
      <div aria-hidden className="flex items-center gap-2">
        <span className="font-bold tabular-nums">3 1</span>
        <span className="flex overflow-hidden rounded border border-slate-300 bg-white">
          {[1, 1, 1, 0, 1].map((filled, i) => (
            <span
              key={i}
              className={cn(
                "flex size-6 items-center justify-center border-slate-300 not-last:border-r",
                filled === 1 && "bg-slate-700",
              )}
            >
              {filled === 0 && <X className="size-4 text-slate-400" />}
            </span>
          ))}
        </span>
      </div>
      <p className="text-center text-xs text-muted-foreground">「3 1」＝ 続けて3マス、あいだをあけて1マス塗る</p>
    </div>
  );
}

function SizeSelect({ current, onStart }: { current: number; onStart: (size: number) => void }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="text-center">
        <Text variant="subheading">大きさを選んでスタート</Text>
        <Text variant="label" tone="muted" className="font-normal">
          数字をヒントにマスを塗ると、絵が出てきます
        </Text>
      </div>
      <HintExample />
      <ul className="flex flex-col gap-2">
        {SIZES.map((info) => (
          <li key={info.size}>
            <button
              type="button"
              onClick={() => onStart(info.size)}
              className={cn(
                "flex w-full items-center gap-4 rounded-2xl border-2 bg-card px-4 py-3 text-left transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none short:py-1.5",
                info.size === current ? "border-primary" : "border-border",
              )}
            >
              <span className="w-18 shrink-0 text-xl font-black tabular-nums">
                {info.size}×{info.size}
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-extrabold">{info.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {(info.rank * BASE_POINTS).toLocaleString()}点 ＋ タイムの点
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PictureLogicGame(props: GameProps) {
  const game = usePictureLogic(props);
  const { phase, info, puzzle, marks, tool, setTool, mistakes, elapsed, result, canPlay } = game;

  if (phase === "select" || !puzzle) {
    return (
      <div className="mx-auto w-full max-w-sm pointer-coarse:max-sm:max-w-none">
        <SizeSelect current={info.size} onStart={game.start} />
      </div>
    );
  }

  return (
    // 盤とボタンが画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う
    <div className="mx-auto flex w-full max-w-[max(260px,calc(100dvh_-_19rem))] flex-col gap-2 select-none pointer-coarse:max-sm:max-w-none short:max-w-[max(240px,calc(100dvh_-_16rem))] short:gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm whitespace-nowrap max-sm:text-xs">
        <span className="font-bold">
          {info.size}×{info.size} <span className="text-muted-foreground short:hidden">{info.name}</span>
        </span>
        <span className="flex items-baseline gap-3 text-muted-foreground max-sm:gap-2">
          <span className={cn(mistakes > 0 && "text-red-600")}>
            ミス <span className="font-bold tabular-nums">{mistakes}</span>
            {mistakes > 0 && (
              <span className="text-xs short:hidden">（+{formatTime(mistakes * MISTAKE_PENALTY_SECONDS)}）</span>
            )}
          </span>
          <span>
            タイム{" "}
            <span className="font-bold text-foreground tabular-nums">{formatTime(Math.floor(elapsed / 1000))}</span>
          </span>
        </span>
      </div>

      <Board game={game} puzzle={puzzle} marks={marks} hidden={props.paused} />

      {phase === "cleared" && result ? (
        <div
          aria-live="polite"
          className="flex h-14 animate-result-pop flex-col items-center justify-center motion-reduce:animate-none"
        >
          <span className="text-xl leading-tight font-extrabold text-primary">「{puzzle.name}」が完成！</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {info.size}×{info.size} {result.base.toLocaleString()} ＋ タイム {formatTime(result.seconds)}{" "}
            {result.time.toLocaleString()}
          </span>
        </div>
      ) : (
        <div className="grid h-14 grid-cols-2 gap-2" role="group" aria-label="塗るか×印か">
          <ToolButton active={tool === "fill"} disabled={!canPlay} label="塗る" onClick={() => setTool("fill")}>
            <Brush className="size-5" />
          </ToolButton>
          <ToolButton active={tool === "cross"} disabled={!canPlay} label="印を付ける" onClick={() => setTool("cross")}>
            <X className="size-5" />
          </ToolButton>
        </div>
      )}
    </div>
  );
}

type BoardProps = {
  game: ReturnType<typeof usePictureLogic>;
  puzzle: Puzzle;
  marks: Mark[];
  hidden: boolean;
};

function Board({ game, puzzle, marks, hidden }: BoardProps) {
  const { info, phase, cursor, setCursor, mistakeCell } = game;
  const { size } = puzzle;
  const cellsRef = useRef<HTMLDivElement>(null);
  const trace = useGridTrace({
    rows: size,
    cols: size,
    targetRef: cellsRef,
    onStart: game.strokeStart,
    onEnter: game.strokeEnter,
    onEnd: game.strokeEnd,
    allowSecondary: true,
  });
  // 2本目の指（手のひらなど）で塗り間違えないよう、最初の指だけを受け付ける
  const primaryOnly = (handler: (event: PointerEvent<HTMLElement>) => void) => (event: PointerEvent<HTMLElement>) => {
    if (event.isPrimary) handler(event);
  };

  const cleared = phase === "cleared";
  // 1マスの大きさ（盤全体の幅に対する %）。数字の文字の大きさにも使う
  const unit = 100 / (size + info.hintSpan);
  const band = unit * info.hintSpan;
  const lines = Array.from({ length: size }, (_, i) => i);
  const hintClass = (done: boolean, active: boolean) =>
    cn(
      "flex items-center justify-end rounded-sm leading-none font-bold tabular-nums transition-colors",
      done ? "text-slate-300" : "text-slate-700",
      active && !done && "bg-sky-200",
    );
  const fontSize = `${unit * 0.44}cqw`;

  return (
    <div
      className="@container relative aspect-square w-full overflow-hidden rounded-xl border-2 border-slate-300 bg-slate-100"
      data-phase={phase}
      data-size={size}
    >
      <div
        className={cn("transition-opacity duration-300", (cleared || hidden) && "opacity-0")}
        aria-hidden={cleared || hidden}
      >
        {/* 上の数字（列）と左の数字（行） */}
        <div
          className="absolute top-0 right-0 grid"
          style={{ left: `${band}%`, height: `${band}%`, gridTemplateColumns: `repeat(${size}, 1fr)`, fontSize }}
        >
          {lines.map((col) => (
            <div
              key={col}
              aria-label={`${col + 1}列目 ${puzzle.colHints[col].join(" ")}`}
              className={cn(hintClass(isLineDone(puzzle, marks, colCells(size, col)), cursor?.col === col), "flex-col")}
              style={{ paddingBottom: "0.2em", gap: "0.06em" }}
            >
              {puzzle.colHints[col].map((hint, i) => (
                <span key={i}>{hint}</span>
              ))}
            </div>
          ))}
        </div>
        <div
          className="absolute bottom-0 left-0 grid"
          style={{ top: `${band}%`, width: `${band}%`, gridTemplateRows: `repeat(${size}, 1fr)`, fontSize }}
        >
          {lines.map((row) => (
            <div
              key={row}
              aria-label={`${row + 1}行目 ${puzzle.rowHints[row].join(" ")}`}
              className={hintClass(isLineDone(puzzle, marks, rowCells(size, row)), cursor?.row === row)}
              style={{ paddingRight: "0.35em", gap: "0.45em" }}
            >
              {puzzle.rowHints[row].map((hint, i) => (
                <span key={i}>{hint}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* マス目。完成したら、数字の欄の上まで広がって1枚の絵になる */}
      <div
        ref={cellsRef}
        role="group"
        aria-label="マス目"
        data-testid="picture-cells"
        className="absolute right-0 bottom-0 grid touch-none bg-white transition-all duration-500 [-webkit-touch-callout:none] motion-reduce:transition-none"
        style={{
          top: cleared ? 0 : `${band}%`,
          left: cleared ? 0 : `${band}%`,
          gridTemplateColumns: `repeat(${size}, 1fr)`,
          gridTemplateRows: `repeat(${size}, 1fr)`,
          backgroundColor: cleared ? PICTURE_BACKGROUND : undefined,
        }}
        onPointerDown={primaryOnly(trace.onPointerDown)}
        onPointerMove={primaryOnly(trace.onPointerMove)}
        onPointerUp={primaryOnly(trace.onPointerUp)}
        onPointerCancel={primaryOnly(trace.onPointerCancel)}
        onPointerLeave={() => setCursor(null)}
        onContextMenu={(event) => event.preventDefault()}
      >
        {puzzle.cells.map((color, cell) => {
          const row = Math.floor(cell / size);
          const col = cell % size;
          const mark = hidden ? 0 : marks[cell];
          const filled = mark === FILLED;
          const current = !cleared && cursor?.row === row && cursor.col === col;
          return (
            <div
              key={cell}
              role="img"
              aria-label={`${row + 1}行${col + 1}列 ${MARK_LABELS[mark]}`}
              data-mark={mark}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && game.canPlay) setCursor({ row, col });
              }}
              className={cn(
                "relative flex items-center justify-center",
                !cleared && "border-t border-l border-slate-300",
                // 10×10 は、数えやすいように真ん中の線を太くする
                !cleared && size === 10 && row === 5 && "border-t-2 border-t-slate-500",
                !cleared && size === 10 && col === 5 && "border-l-2 border-l-slate-500",
                !cleared && !filled && (cursor?.row === row || cursor?.col === col) && "bg-sky-50",
                mark === WRONG && !cleared && "bg-red-100",
              )}
            >
              {filled && (
                <span
                  className={cn(
                    "absolute transition-all duration-500 motion-reduce:transition-none",
                    cleared
                      ? "-inset-[0.5px]"
                      : "inset-[4%] animate-[tile-pop_160ms_ease-out] rounded-[12%] motion-reduce:animate-none",
                  )}
                  style={{
                    backgroundColor: cleared ? PALETTE[color] : PALETTE.k,
                    // 左上から順に色が付く
                    transitionDelay: cleared ? `${(row + col) * (600 / size)}ms` : undefined,
                  }}
                />
              )}
              {!cleared && (mark === CROSS || mark === WRONG) && (
                <X
                  aria-hidden
                  className={cn(
                    "size-[62%]",
                    mark === WRONG ? "animate-shake text-red-500 motion-reduce:animate-none" : "text-slate-300",
                  )}
                />
              )}
              {!cleared && mark === WRONG && mistakeCell === cell && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-full z-10 animate-score-gain text-sm font-extrabold whitespace-nowrap text-red-600"
                >
                  +{MISTAKE_PENALTY_SECONDS}秒
                </span>
              )}
              {current && <span className="pointer-events-none absolute inset-0 z-10 ring-2 ring-sky-500 ring-inset" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type ToolButtonProps = { active: boolean; disabled: boolean; label: string; onClick: () => void; children: ReactNode };

function ToolButton({ active, disabled, label, onClick, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      // マウスで押したあとにフォーカスが残ると、一時停止の P キーが効かなくなるため
      onMouseDown={(event) => event.preventDefault()}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl text-base font-bold transition-colors disabled:opacity-40",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70",
      )}
    >
      {children}
      {label}
    </button>
  );
}
