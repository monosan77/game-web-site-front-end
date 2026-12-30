"use client";

import type { ReactNode } from "react";
import { Eraser, Pencil, Star, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Text } from "@/components/ui/Text";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { LEVELS, MISTAKE_PENALTY_SECONDS, levelInfo } from "@/app/play/[slug]/_games/numberPlace/constants";
import {
  SIZE,
  colOf,
  isGiven,
  isWrong,
  memoBit,
  placedCounts,
  rowOf,
  sees,
  type Level,
} from "@/app/play/[slug]/_games/numberPlace/logic";
import { useNumberPlace } from "@/app/play/[slug]/_games/numberPlace/useNumberPlace";

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function Stars({ level, className }: { level: Level; className?: string }) {
  return (
    <span role="img" aria-label={`★${level}`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={cn("size-3.5", i <= level ? "fill-amber-400 text-amber-400" : "text-slate-300")}
        />
      ))}
    </span>
  );
}

function LevelSelect({ current, onStart }: { current: Level; onStart: (level: Level) => void }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="text-center">
        <Text variant="subheading" as="h2">
          難しさを選んでスタート
        </Text>
        <Text variant="label" tone="muted" className="font-normal">
          選ぶとすぐにタイムが進みます。★が多いほど、点が大きくなります
        </Text>
      </div>
      <ul className="flex flex-col gap-2">
        {LEVELS.map((info) => (
          <li key={info.level}>
            <button
              type="button"
              onClick={() => onStart(info.level)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border-2 bg-card px-4 py-2.5 text-left transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none short:py-1.5",
                info.level === current ? "border-primary" : "border-border",
              )}
            >
              <span className="flex w-30 shrink-0 flex-col gap-0.5 whitespace-nowrap">
                <Stars level={info.level} />
                <span className="text-sm font-extrabold">{info.name}</span>
              </span>
              <span className="text-xs text-muted-foreground">{info.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NumberPlaceGame(props: GameProps) {
  const {
    phase,
    level,
    puzzle,
    board,
    selected,
    memoMode,
    mistakes,
    elapsed,
    flash,
    shake,
    result,
    canUndo,
    start,
    select,
    input,
    eraseSelected,
    undo,
    toggleMemoMode,
  } = useNumberPlace(props);

  if (phase === "select" || !puzzle || !board) {
    return (
      // PC・タブレットでは画面の高さに収まるよう幅を絞る
      <div className="mx-auto w-full max-w-[max(280px,calc(100dvh_-_17rem))] pointer-coarse:max-sm:max-w-none">
        <LevelSelect current={level} onStart={start} />
      </div>
    );
  }

  const seconds = Math.floor(elapsed / 1000);
  const counts = placedCounts(puzzle, board);
  const selectedValue = selected === null ? 0 : board.values[selected];
  const hidden = props.paused;
  const playing = phase === "playing";

  return (
    // 盤面と数字ボタンが画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う
    <div className="mx-auto flex w-full max-w-[max(260px,calc(100dvh_-_21rem))] flex-col gap-2 pointer-coarse:max-sm:max-w-none short:max-w-[max(240px,calc(100dvh_-_18rem))] short:gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm whitespace-nowrap max-sm:text-xs">
        <span className="flex items-center gap-2">
          <Stars level={level} />
          <span className="font-bold">{levelInfo(level).name}</span>
        </span>
        <span className="flex items-baseline gap-3 text-muted-foreground max-sm:gap-2">
          <span className={cn(mistakes > 0 && "text-red-600")}>
            ミス <span className="font-bold tabular-nums">{mistakes}</span>
            {mistakes > 0 && (
              <span className="text-xs max-sm:hidden">（+{formatTime(mistakes * MISTAKE_PENALTY_SECONDS)}）</span>
            )}
          </span>
          <span>
            タイム <span className="font-bold text-foreground tabular-nums">{formatTime(seconds)}</span>
          </span>
        </span>
      </div>

      <div className="relative w-full select-none">
        {/* 3×3 のブロックを並べ、ブロックの境目を太く見せる。文字の大きさは盤面の幅に合わせる（cqw） */}
        <div
          role="group"
          aria-label="ナンプレの盤面"
          className="@container grid aspect-square w-full grid-cols-3 grid-rows-3 gap-0.5 overflow-hidden rounded-xl border-2 border-slate-700 bg-slate-700"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((box) => (
            <div key={box} className="grid grid-cols-3 grid-rows-3 gap-px bg-slate-300">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
                const cell = (Math.floor(box / 3) * 3 + Math.floor(i / 3)) * SIZE + (box % 3) * 3 + (i % 3);
                const value = hidden ? 0 : board.values[cell];
                const memo = hidden ? 0 : board.memos[cell];
                const given = isGiven(puzzle, cell);
                const wrong = !hidden && isWrong(puzzle, board, cell);
                const isSelected = !hidden && selected === cell;
                const related = !hidden && selected !== null && sees(selected, cell);
                const sameDigit = !hidden && selectedValue !== 0 && value === selectedValue;
                const flashing = flash.cells.includes(cell);
                return (
                  <button
                    key={cell}
                    type="button"
                    aria-label={`${rowOf(cell) + 1}行${colOf(cell) + 1}列 ${value || "空き"}`}
                    aria-pressed={isSelected}
                    onClick={() => select(cell)}
                    className={cn(
                      "relative flex items-center justify-center overflow-hidden text-[6.5cqw] leading-none outline-none",
                      "bg-white",
                      related && "bg-sky-50",
                      sameDigit && "bg-sky-200",
                      wrong && "bg-red-100",
                      isSelected && "bg-sky-300",
                      given
                        ? "font-bold text-slate-800"
                        : wrong
                          ? "font-bold text-red-600"
                          : "font-semibold text-blue-600",
                    )}
                  >
                    {value !== 0 ? (
                      <span
                        key={wrong && shake?.cell === cell ? `shake-${shake.key}` : "value"}
                        className={cn(wrong && "animate-shake motion-reduce:animate-none")}
                      >
                        {value}
                      </span>
                    ) : (
                      memo !== 0 && (
                        <span className="grid size-full grid-cols-3 grid-rows-3 p-px text-[2.9cqw] leading-none font-semibold text-slate-500">
                          {DIGITS.map((digit) => (
                            <span
                              key={digit}
                              className={cn(
                                "flex items-center justify-center rounded-sm",
                                selectedValue === digit && "bg-sky-200 text-slate-800",
                              )}
                            >
                              {memo & memoBit(digit) ? digit : ""}
                            </span>
                          ))}
                        </span>
                      )
                    )}
                    {flashing && (
                      <span
                        key={flash.key}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 animate-flash bg-amber-300 motion-reduce:hidden"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {phase === "cleared" && result && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-background px-6 py-4 text-center shadow-xl motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">クリア！</span>
              <span className="text-sm text-muted-foreground">
                タイム <span className="font-bold text-foreground">{formatTime(result.seconds)}</span>
                {mistakes > 0 &&
                  `（${formatTime(result.seconds - mistakes * MISTAKE_PENALTY_SECONDS)} ＋ ミス ${mistakes} 回 ${formatTime(mistakes * MISTAKE_PENALTY_SECONDS)}）`}
              </span>
              <span className="text-sm tabular-nums">
                ★{level} {result.levelPoints.toLocaleString()} ＋ タイム {result.timePoints.toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 数字ボタン。下の小さな数は、あと何個入れられるか */}
      <div className="grid grid-cols-9 gap-1">
        {DIGITS.map((digit) => {
          const remaining = SIZE - counts[digit];
          return (
            <button
              key={digit}
              type="button"
              onClick={() => input(digit)}
              disabled={!playing || remaining === 0}
              aria-label={`${digit}${memoMode ? "（メモ）" : ""}`}
              className={cn(
                "flex h-12 flex-col items-center justify-center rounded-lg bg-muted text-xl leading-none font-bold transition-colors hover:bg-muted/70 active:bg-sky-200 disabled:opacity-30 short:h-10",
                memoMode ? "text-slate-500" : "text-blue-600",
                selectedValue === digit && "ring-2 ring-sky-400",
              )}
            >
              {digit}
              <span className="mt-0.5 text-[0.6rem] font-semibold text-muted-foreground tabular-nums">
                {remaining > 0 ? remaining : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <ToolButton onClick={undo} disabled={!playing || !canUndo} label="戻す" keyLabel="Z">
          <Undo2 className="size-[18px]" />
        </ToolButton>
        <ToolButton onClick={eraseSelected} disabled={!playing} label="消す" keyLabel="Del">
          <Eraser className="size-[18px]" />
        </ToolButton>
        <ToolButton
          onClick={toggleMemoMode}
          disabled={!playing}
          label={memoMode ? "メモ オン" : "メモ オフ"}
          keyLabel="M"
          active={memoMode}
        >
          <Pencil className="size-[18px]" />
        </ToolButton>
      </div>
    </div>
  );
}

function ToolButton({
  onClick,
  disabled,
  label,
  keyLabel,
  active,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  keyLabel: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-colors disabled:opacity-40 short:h-9",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70",
      )}
    >
      {children}
      {label}
      <span className="hidden text-2xs font-normal opacity-60 pointer-fine:inline">{keyLabel}</span>
    </button>
  );
}
