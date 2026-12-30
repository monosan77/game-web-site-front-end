"use client";

import { memo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useDragDrop, type DragPoint } from "@/app/play/[slug]/_games/useDragDrop";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  BLOCK_STYLES,
  CLEAR_STAGGER_MS,
  COMBO_FRAME_STYLES,
  COMBO_KEEP_MOVES,
  TOUCH_LIFT_PX,
} from "@/app/play/[slug]/_games/blockPuzzle/constants";
import { BOARD_SIZE, canPlaceAnywhere, previewPlacement } from "@/app/play/[slug]/_games/blockPuzzle/logic";
import type { Shape } from "@/app/play/[slug]/_games/blockPuzzle/pieces";
import { playMiss, playPickUp } from "@/app/play/[slug]/_games/blockPuzzle/sounds";
import { useBlockPuzzle, type MoveEffect } from "@/app/play/[slug]/_games/blockPuzzle/useBlockPuzzle";

// ブロック1マス。after でつや（上の明るい帯）を重ねて、ぷっくりした立体に見せる
const GLOSS =
  "after:pointer-events-none after:absolute after:inset-x-[14%] after:top-[9%] after:h-[22%] after:rounded-full after:bg-white/40";
const BLOCK = cn("absolute inset-0 rounded-[18%]", GLOSS);
// 破片の大きさ（マスに対する割合）
const SHARD_SIZE = 0.4;

// 盤面のマスの間隔（1マス＋すき間）と、すき間の大きさ（px）
type Metrics = { pitch: number; gap: number };

// ドラッグ中の予告: 置かれるマスと、そろって消えるマス
type Hover = { cells: Set<number>; clearing: Set<number>; color: number };

function clearDelay(index: number): number {
  return (Math.floor(index / BOARD_SIZE) + (index % BOARD_SIZE)) * CLEAR_STAGGER_MS;
}

type BoardCellProps = {
  color: number | null;
  // 置いたら入る位置なら、そのピースの配色
  hoverColor: number | null;
  // 置いたら消える
  willClear: boolean;
  // 直前に置いたマスなら、その手の番号（弾む演出を再生し直すため）
  placedKey: number | null;
  // 直前の手で消えたマスなら、消える前の配色
  clearedColor: number | null;
  clearKey: number;
  clearDelay: number;
};

const BoardCell = memo(function BoardCell({
  color,
  hoverColor,
  willClear,
  placedKey,
  clearedColor,
  clearKey,
  clearDelay,
}: BoardCellProps) {
  const highlight = willClear && "ring-[3px] ring-white ring-inset brightness-110";
  let block = null;
  if (color !== null) {
    block = (
      <div
        key={placedKey ?? "static"}
        className={cn(
          BLOCK,
          BLOCK_STYLES[color],
          placedKey !== null && "animate-block-place motion-reduce:animate-none",
          highlight,
        )}
      />
    );
  } else if (hoverColor !== null) {
    block = <div className={cn(BLOCK, BLOCK_STYLES[hoverColor], willClear ? highlight : "opacity-50")} />;
  } else if (clearedColor !== null) {
    // 白く光ってから、縮んで消える
    block = (
      <div
        key={clearKey}
        className={cn(BLOCK, BLOCK_STYLES[clearedColor], "animate-gem-clear motion-reduce:hidden")}
        style={{ animationDelay: `${clearDelay}ms` }}
      >
        <div className="absolute inset-0 animate-flash rounded-[18%] bg-white" />
      </div>
    );
  }
  return (
    <div className="relative rounded-[18%] bg-white/[0.07] shadow-[inset_0_2px_3px_rgba(0,0,0,0.35)]">{block}</div>
  );
});

// 消えた行・列（消えたマスの中で、1列すべてそろっているもの）
function clearedLines(cleared: MoveEffect["clearedCells"]): { rows: number[]; cols: number[] } {
  const set = new Set(cleared.map((c) => c.index));
  const all = Array.from({ length: BOARD_SIZE }, (_, i) => i);
  return {
    rows: all.filter((row) => all.every((col) => set.has(row * BOARD_SIZE + col))),
    cols: all.filter((col) => all.every((row) => set.has(row * BOARD_SIZE + col))),
  };
}

// 消えたマスから飛び散る破片と、消えた行・列を走る光の帯、ライン消しの得点
function ClearEffects({ effect }: { effect: MoveEffect }) {
  const cellPercent = 100 / BOARD_SIZE;
  const lines = clearedLines(effect.clearedCells);
  return (
    <div key={effect.key} className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {lines.rows.map((row) => (
        <div
          key={`row-${row}`}
          className="absolute inset-x-0 origin-left animate-line-beam rounded-full bg-gradient-to-r from-white/0 via-white to-white/0 shadow-[0_0_16px_6px_rgba(255,255,255,0.7)]"
          style={{ top: `${(row + 0.3) * cellPercent}%`, height: `${cellPercent * 0.4}%` }}
        />
      ))}
      {lines.cols.map((col) => (
        <div
          key={`col-${col}`}
          className="absolute inset-y-0 origin-top animate-line-beam-y rounded-full bg-gradient-to-b from-white/0 via-white to-white/0 shadow-[0_0_16px_6px_rgba(255,255,255,0.7)]"
          style={{ left: `${(col + 0.3) * cellPercent}%`, width: `${cellPercent * 0.4}%` }}
        />
      ))}
      {effect.shards.map((shard) => {
        const row = Math.floor(shard.index / BOARD_SIZE);
        const col = shard.index % BOARD_SIZE;
        const style = {
          left: `${(col + 0.5 - SHARD_SIZE / 2) * cellPercent}%`,
          top: `${(row + 0.5 - SHARD_SIZE / 2) * cellPercent}%`,
          width: `${SHARD_SIZE * cellPercent}%`,
          height: `${SHARD_SIZE * cellPercent}%`,
          // translate の % は破片自身の大きさが基準なので、マスの倍率を破片の倍率に直す
          "--dx": `${(shard.dx / SHARD_SIZE) * 100}%`,
          "--dy": `${(shard.dy / SHARD_SIZE) * 100}%`,
          "--rot": `${shard.rot}deg`,
          animationDelay: `${clearDelay(shard.index)}ms`,
        } as CSSProperties;
        return (
          <div
            key={shard.id}
            className={cn("absolute animate-block-shard rounded-[20%]", BLOCK_STYLES[shard.color])}
            style={style}
          />
        );
      })}
      {effect.center && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${effect.center.x * 100}%`, top: `${effect.center.y * 100}%` }}
        >
          <p className="animate-clear-score text-3xl font-black whitespace-nowrap text-white [-webkit-text-stroke:1.5px_#0f172a] [paint-order:stroke_fill] sm:text-4xl">
            +{effect.gained.toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}

function ShapeView({ shape, cellSize, gap }: { shape: Shape; cellSize: string; gap: string }) {
  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${shape.cols}, ${cellSize})`,
        gridTemplateRows: `repeat(${shape.rows}, ${cellSize})`,
        gap,
      }}
    >
      {shape.cells.map((cell) => (
        <div
          key={`${cell.row}-${cell.col}`}
          className={cn("relative rounded-[18%]", GLOSS, BLOCK_STYLES[shape.color])}
          style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }}
        />
      ))}
    </div>
  );
}

// ライン消しの表示。1本だけ消したときは出さない（消えた場所の得点で足りる）
function clearBanner(lines: number, combo: number, allClear: boolean): string[] {
  const texts: string[] = [];
  if (allClear) texts.push("ALL CLEAR!");
  if (lines >= 2) texts.push(`${lines} LINES`);
  if (combo >= 2) texts.push(`COMBO ×${combo}`);
  return texts;
}

export function BlockPuzzleGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const { state, effect, bump, placePiece } = useBlockPuzzle(props);
  const [hover, setHover] = useState<Hover | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  // 運んでいるピースの左上が乗るマス（ピースの中心を point に合わせ、いちばん近いマスに吸い付ける）
  function anchorAt(shape: Shape, point: DragPoint) {
    const grid = gridRef.current;
    if (!grid) {
      return null;
    }
    const rect = grid.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const pitch = (rect.width + gap) / BOARD_SIZE;
    const left = point.x - (shape.cols * pitch - gap) / 2;
    const top = point.y - (shape.rows * pitch - gap) / 2;
    return {
      row: Math.round((top - rect.top) / pitch),
      col: Math.round((left - rect.left) / pitch),
      metrics: { pitch, gap },
      overBoard: point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom,
    };
  }

  const { drag, dragHandlers } = useDragDrop<number>({
    touchLift: TOUCH_LIFT_PX,
    disabled: state.over,
    onStart: () => {
      primeAudio();
      playPickUp();
    },
    onMove: (handIndex, point) => {
      const piece = state.hand[handIndex];
      const anchor = piece && anchorAt(piece.shape, point);
      if (!piece || !anchor) {
        return;
      }
      setMetrics(anchor.metrics);
      const preview = previewPlacement(state.board, piece.shape, anchor.row, anchor.col);
      setHover(
        preview && { cells: new Set(preview.cells), clearing: new Set(preview.clearing), color: piece.shape.color },
      );
    },
    onDrop: (handIndex, point) => {
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      setHover(null);
      const piece = state.hand[handIndex];
      const anchor = piece && anchorAt(piece.shape, point);
      if (anchor && !placePiece(handIndex, anchor.row, anchor.col) && anchor.overBoard) {
        playMiss();
      }
    },
    onCancel: () => setHover(null),
  });

  const placedCells = new Set(effect?.placedCells);
  const clearedColors = new Map(effect?.clearedCells.map(({ index, color }) => [index, color]));
  const banner = effect ? clearBanner(effect.lines, effect.combo, effect.allClear) : [];
  const dragging = drag && state.hand[drag.item];
  const comboFrame = state.combo > 0 ? COMBO_FRAME_STYLES[Math.min(state.combo, COMBO_FRAME_STYLES.length) - 1] : null;

  return (
    <div className="flex w-full flex-col items-center gap-3 select-none">
      <div className="flex h-8 items-center justify-center text-sm">
        {state.combo > 0 ? (
          <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-700">
            COMBO {state.combo} ・ あと {COMBO_KEEP_MOVES - state.missStreak} 手以内に消すと ×{state.combo + 1}
          </span>
        ) : (
          <span className="text-muted-foreground">行か列をそろえると消える</span>
        )}
      </div>

      {/* 2ライン以上消すたびに key を変えて、ふくらむ演出を再生し直す */}
      <div key={bump} className={cn("w-full", bump > 0 && "animate-board-bump motion-reduce:animate-none")}>
        <div
          role="application"
          aria-label={`ブロックパズルの盤面（スコア ${state.score}）`}
          className={cn(
            "relative w-full rounded-2xl bg-gradient-to-b from-slate-700 to-slate-800 p-1.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] sm:p-2",
            state.over && "animate-shake motion-reduce:animate-none",
          )}
        >
          {comboFrame && (
            <div className={cn("pointer-events-none absolute -inset-1 rounded-[1.25rem] transition-all", comboFrame)} />
          )}

          <div className="relative">
            <div ref={gridRef} className="grid aspect-square w-full grid-cols-8 grid-rows-8 gap-1">
              {state.board.map((color, index) => {
                const clearedColor = clearedColors.get(index);
                return (
                  <BoardCell
                    key={index}
                    color={color}
                    hoverColor={hover?.cells.has(index) ? hover.color : null}
                    willClear={hover?.clearing.has(index) ?? false}
                    placedKey={effect && placedCells.has(index) ? effect.key : null}
                    clearedColor={clearedColor ?? null}
                    clearKey={effect?.key ?? 0}
                    clearDelay={clearDelay(index)}
                  />
                );
              })}
            </div>
            {effect && effect.lines > 0 && <ClearEffects effect={effect} />}
          </div>

          {effect && banner.length > 0 && (
            <div
              key={effect.key}
              className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center gap-1 motion-reduce:animate-none"
            >
              {banner.map((text) => (
                <p
                  key={text}
                  className="bg-gradient-to-b from-yellow-200 to-amber-400 bg-clip-text px-2 text-3xl font-black tracking-wide text-transparent drop-shadow-[0_2px_0_rgba(15,23,42,0.9)] [-webkit-text-stroke:1px_rgba(120,53,15,0.6)] sm:text-4xl"
                >
                  {text}
                </p>
              ))}
            </div>
          )}

          {state.over && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-slate-900/30">
              <p className="rounded-full bg-white px-5 py-2 font-bold text-slate-700 shadow">置ける場所がありません</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid w-full grid-cols-3 gap-2 sm:gap-3">
        {state.hand.map((piece, index) => {
          if (!piece) {
            return (
              <div
                key={`empty-${index}`}
                className="aspect-[5/4] rounded-2xl border-2 border-dashed border-slate-300"
              />
            );
          }
          const placeable = canPlaceAnywhere(state.board, piece.shape);
          return (
            <div
              key={piece.id}
              role="img"
              aria-label={placeable ? "ピース（ドラッグして盤面に置く）" : "置ける場所のないピース"}
              className={cn(
                "@container flex aspect-[5/4] touch-none items-center justify-center rounded-2xl bg-gradient-to-b from-slate-700 to-slate-800 shadow-[inset_0_2px_6px_rgba(0,0,0,0.3)]",
                placeable && !state.over && "cursor-grab active:cursor-grabbing",
              )}
              {...dragHandlers(index)}
            >
              <div
                className={cn(
                  "animate-tile-appear transition-opacity motion-reduce:animate-none",
                  drag?.item === index && "opacity-0",
                  !placeable && "opacity-35 grayscale",
                )}
              >
                {/* 5マスの直線でも、置き場（高さは幅の 80%）の上下に余白が残る大きさ */}
                <ShapeView shape={piece.shape} cellSize="12cqw" gap="2cqw" />
              </div>
            </div>
          );
        })}
      </div>

      {drag &&
        dragging &&
        metrics &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 drop-shadow-lg"
            style={{
              left: drag.point.x - (dragging.shape.cols * metrics.pitch - metrics.gap) / 2,
              top: drag.point.y - (dragging.shape.rows * metrics.pitch - metrics.gap) / 2,
            }}
          >
            <ShapeView shape={dragging.shape} cellSize={`${metrics.pitch - metrics.gap}px`} gap={`${metrics.gap}px`} />
          </div>,
          document.body,
        )}
    </div>
  );
}
