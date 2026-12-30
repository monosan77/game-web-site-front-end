"use client";

import { memo, useRef, type CSSProperties } from "react";
import { Bomb, Flag, Pickaxe, Timer, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridPointer } from "@/app/play/[slug]/_games/useGridPointer";
import { NUMBER_COLORS } from "@/app/play/[slug]/_games/minesweeper/constants";
import { countFlags, safeCellCount, timeBonus, type MineCell } from "@/app/play/[slug]/_games/minesweeper/logic";
import { stageAt } from "@/app/play/[slug]/_games/minesweeper/stages";
import { useMinesweeper, type TapMode } from "@/app/play/[slug]/_games/minesweeper/useMinesweeper";

type CellViewProps = {
  cell: MineCell;
  // 市松模様にするか
  alt: boolean;
  // 地雷を踏んだあと（答えを見せる）
  over: boolean;
  exploded: boolean;
  revealDelay: number | undefined;
};

const CellView = memo(function CellView({ cell, alt, over, exploded, revealDelay }: CellViewProps) {
  const icon = "size-[62%]";
  if (cell.status === "open") {
    if (cell.mine) {
      return (
        <div className="flex items-center justify-center rounded-[18%] bg-rose-500 text-white">
          <Bomb className={icon} strokeWidth={2.5} />
        </div>
      );
    }
    return (
      <div
        className={cn(
          "flex animate-cell-reveal items-center justify-center rounded-[18%] font-extrabold motion-reduce:animate-none",
          alt ? "bg-slate-100" : "bg-slate-50",
          NUMBER_COLORS[cell.adjacent],
        )}
        style={revealDelay ? { animationDelay: `${revealDelay}ms` } : undefined}
      >
        {cell.adjacent > 0 ? cell.adjacent : null}
      </div>
    );
  }

  const covered = cn(
    "flex items-center justify-center rounded-[18%] shadow-[inset_0_-3px_0_rgba(2,132,199,0.35)] transition-colors",
    alt ? "bg-sky-300" : "bg-sky-400",
    !over && "pointer-fine:hover:bg-sky-200",
  );
  // 答え合わせ: 見つけていない地雷と、間違った旗
  if (over && cell.mine && cell.status === "hidden") {
    return (
      <div className={cn(covered, "bg-rose-100 text-rose-600", exploded && "bg-rose-500")}>
        <Bomb className={icon} strokeWidth={2.5} />
      </div>
    );
  }
  if (cell.status === "flag") {
    const wrong = over && !cell.mine;
    return (
      <div className={cn(covered, "relative text-rose-600")}>
        <Flag className={cn(icon, "fill-rose-500")} strokeWidth={2.5} />
        {wrong && <X className="absolute size-[90%] text-slate-800" strokeWidth={3} />}
      </div>
    );
  }
  return <div className={covered} />;
});

function ModeToggle({ mode, onChange }: { mode: TapMode; onChange: (mode: TapMode) => void }) {
  const options: { value: TapMode; label: string; Icon: typeof Flag }[] = [
    { value: "open", label: "開ける", Icon: Pickaxe },
    { value: "flag", label: "旗", Icon: Flag },
  ];
  return (
    <div role="radiogroup" aria-label="タップの操作" className="flex shrink-0 rounded-full bg-slate-200 p-0.5">
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={mode === value}
          onClick={() => onChange(value)}
          className={cn(
            "flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold transition-colors",
            mode === value
              ? value === "flag"
                ? "bg-rose-500 text-white shadow"
                : "bg-primary text-primary-foreground shadow"
              : "text-muted-foreground",
          )}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}
    </div>
  );
}

export function MinesweeperGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const {
    stage,
    board,
    phase,
    mode,
    setMode,
    elapsed,
    revealDelays,
    exploded,
    clearResult,
    handleTap,
    handleLongPress,
    handleSecondaryTap,
  } = useMinesweeper(props);
  const { rows, cols } = board;
  const pointerHandlers = useGridPointer({
    rows,
    cols,
    targetRef: gridRef,
    onTap: handleTap,
    onLongPress: handleLongPress,
    onSecondaryTap: handleSecondaryTap,
  });
  const over = phase === "over";
  const minesLeft = board.mines - countFlags(board);
  const bonus = timeBonus(safeCellCount(board), elapsed);

  return (
    // 盤面は縦長なので、全体が画面の高さに収まるよう、幅を「(画面の高さ − ヘッダーなど) × 列 / 行」までにする。
    // 小さい盤面が大きくなりすぎないよう、1マス 4rem までにする
    <div
      className="mx-auto flex w-full min-w-[260px] flex-col gap-2"
      style={{ maxWidth: `min(calc((100dvh - 19rem) * ${cols} / ${rows}), ${cols * 4}rem)` }}
    >
      <div className="flex w-full items-center justify-between gap-2 text-sm font-bold tabular-nums">
        <div className="flex items-center gap-3">
          <span className="text-primary">STAGE {stage}</span>
          <span className="flex items-center gap-1 text-foreground" role="group" aria-label="残りの地雷">
            <Bomb size={15} />
            {minesLeft}
          </span>
          <span className="flex items-center gap-1 text-muted-foreground" role="group" aria-label="経過時間">
            <Timer size={15} />
            {Math.floor(elapsed / 1000)}
          </span>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>

      <div
        className={cn(
          "@container relative w-full touch-none rounded-2xl bg-slate-300 p-1 select-none [-webkit-touch-callout:none]",
          over && "pointer-events-none animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <div
          ref={gridRef}
          className="grid w-full gap-0.5 sm:gap-1"
          style={
            {
              aspectRatio: `${cols} / ${rows}`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              fontSize: `calc(100cqw / ${cols} * 0.55)`,
            } as CSSProperties
          }
        >
          {board.cells.map((cell, i) => (
            <CellView
              key={i}
              cell={cell}
              alt={(Math.floor(i / cols) + (i % cols)) % 2 === 1}
              over={over}
              exploded={exploded === i}
              revealDelay={revealDelays[i]}
            />
          ))}
        </div>

        {/* ステージ到達の演出。表示して消える */}
        {stage > 1 && phase === "ready" && (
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
              <span className="text-sm font-bold tabular-nums">クリアボーナス +{clearResult.clear}</span>
              <span className="text-sm font-bold tabular-nums">タイムボーナス +{clearResult.time}</span>
            </div>
          </div>
        )}

        {phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              好きなマスを開けてスタート
            </p>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground tabular-nums">
        {phase === "playing" ? (
          <>
            今クリアすると タイムボーナス <span className="text-primary">+{bonus}</span>
          </>
        ) : (
          <>数字は周り8マスの地雷の数。勘に頼らず、推理だけで解けます</>
        )}
      </p>
    </div>
  );
}
