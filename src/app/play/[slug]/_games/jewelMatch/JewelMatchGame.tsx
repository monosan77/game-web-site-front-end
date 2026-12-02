"use client";

import { useRef, type CSSProperties } from "react";
import { Flame, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridPointer } from "@/app/play/[slug]/_games/useGridPointer";
import {
  FEVER_GAUGE_MAX,
  FEVER_SCORE_MULTIPLIER,
  FEVER_SECONDS,
  TIME_LIMIT,
  TIME_WARNING,
} from "@/app/play/[slug]/_games/jewelMatch/constants";
import { CELL_SIZE, GemBody, GemView, cellTransform } from "@/app/play/[slug]/_games/jewelMatch/GemView";
import { BOARD_SIZE, type Gem } from "@/app/play/[slug]/_games/jewelMatch/logic";
import { useJewelMatch, type Flash, type Popup } from "@/app/play/[slug]/_games/jewelMatch/useJewelMatch";

const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

// 残り時間（盤面の上）。残りわずかになったら赤くする
function TimeBar({ timeLeft, started }: { timeLeft: number; started: boolean }) {
  const seconds = timeLeft / 1000;
  const warning = started && seconds <= TIME_WARNING;
  return (
    <div className="flex w-full items-center gap-3">
      <span
        className={cn(
          "flex w-32 shrink-0 items-center gap-1 text-sm font-bold whitespace-nowrap tabular-nums",
          warning ? "text-rose-600" : "text-foreground",
        )}
      >
        <Timer size={16} />
        残り {seconds.toFixed(1)} 秒
      </span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-100 ease-linear",
            warning ? "bg-rose-500" : "bg-primary",
          )}
          style={{ width: `${Math.min(100, (seconds / TIME_LIMIT) * 100)}%` }}
        />
      </div>
    </div>
  );
}

// フィーバーのゲージ。満タンになるとフィーバー中の残り時間を表示する
function FeverBar({ gauge, feverLeft }: { gauge: number; feverLeft: number }) {
  const fever = feverLeft > 0;
  return (
    <div className="flex w-full items-center gap-3">
      <span
        className={cn(
          "flex w-32 shrink-0 items-center gap-1 text-sm font-bold whitespace-nowrap tabular-nums",
          fever ? "text-amber-600" : "text-muted-foreground",
        )}
      >
        <Flame size={16} className={fever ? "fill-amber-400" : undefined} />
        {/* 小数まで出すと幅が足りず折り返すので、残り秒数は切り上げた整数で出す（残量はゲージで見せる） */}
        {fever ? `FEVER ×${FEVER_SCORE_MULTIPLIER} ${Math.ceil(feverLeft / 1000)}秒` : "フィーバー"}
      </span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200 ease-out",
            fever
              ? "animate-pulse bg-gradient-to-r from-amber-400 to-rose-500 motion-reduce:animate-none"
              : "bg-amber-400",
          )}
          style={{ width: `${fever ? (feverLeft / (FEVER_SECONDS * 1000)) * 100 : (gauge / FEVER_GAUGE_MAX) * 100}%` }}
        />
      </div>
    </div>
  );
}

// 効果の範囲を光らせる（left / top の % は盤面の大きさが基準なので、1マスの大きさ CELL_SIZE をそのまま使える）
function FlashView({ flash }: { flash: Flash }) {
  const [rowFrom, rowTo] = flash.rows;
  const [colFrom, colTo] = flash.cols;
  const span = (count: number) => `calc(${CELL_SIZE} * ${count} + var(--gap) * ${count - 1})`;
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-20 animate-flash motion-reduce:hidden",
        flash.round ? "rounded-[40%] bg-amber-200" : "rounded-lg bg-white",
      )}
      style={{
        left: `calc(${colFrom} * (${CELL_SIZE} + var(--gap)))`,
        top: `calc(${rowFrom} * (${CELL_SIZE} + var(--gap)))`,
        width: span(colTo - colFrom + 1),
        height: span(rowTo - rowFrom + 1),
      }}
    />
  );
}

function PopupView({ popup }: { popup: Popup }) {
  return (
    <div
      className="pointer-events-none absolute z-30 flex items-center justify-center"
      style={{ top: 0, left: 0, width: CELL_SIZE, height: CELL_SIZE, transform: cellTransform(popup.row, popup.col) }}
    >
      <span
        className={cn(
          "animate-score-gain font-extrabold whitespace-nowrap drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]",
          popup.big ? "text-3xl text-primary" : "text-sm text-foreground",
        )}
      >
        {popup.text}
      </span>
    </div>
  );
}

// 特殊な宝石の作り方と効果の早見表（盤面の下に常に出す）
const LEGEND: { gem: Gem; make: string; effect: string }[] = [
  { gem: { id: -1, color: 4, special: "line" }, make: "4つ", effect: "縦横1列" },
  { gem: { id: -2, color: 0, special: "bomb" }, make: "L・T字", effect: "周り3×3" },
  { gem: { id: -3, color: -1, special: "rainbow" }, make: "5つ", effect: "同じ色すべて" },
];

function Legend() {
  return (
    <div className="flex w-full flex-col gap-1.5 rounded-2xl border border-border bg-card px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        {LEGEND.map(({ gem, make, effect }) => (
          <span key={gem.id} className="flex items-center gap-1.5 text-xs">
            <span className="flex size-6 items-center justify-center">
              <GemBody gem={gem} />
            </span>
            <span className="font-bold text-foreground">{make}</span>
            <span className="text-muted-foreground">→ {effect}</span>
          </span>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        光る宝石は<span className="font-bold text-foreground">入れ替えるだけで発動</span>
        。光る宝石どうしを入れ替えると、もっと強力に!
      </p>
    </div>
  );
}

export function JewelMatchGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const {
    board,
    phase,
    selected,
    clearing,
    drops,
    createdIds,
    flashes,
    popups,
    reshuffling,
    timeLeft,
    feverGauge,
    feverLeft,
    handleTap,
    handleSwipe,
  } = useJewelMatch(props);
  const pointerHandlers = useGridPointer({
    rows: BOARD_SIZE,
    cols: BOARD_SIZE,
    targetRef: gridRef,
    onTap: handleTap,
    onSwipe: handleSwipe,
  });
  const fever = feverLeft > 0;

  // ID 順に並べて、既存の要素の並び順を変えないようにする（並び替えると移動の transition が途切れる）
  const gems = board
    .flatMap((row, r) => row.map((gem, c) => (gem ? { gem, row: r, col: c } : null)))
    .filter((g): g is { gem: Gem; row: number; col: number } => g !== null)
    .sort((a, b) => a.gem.id - b.gem.id);

  return (
    // 盤面の上下にゲージと早見表があるので、全体が画面の高さに収まるよう、盤面の幅を「画面の高さ − ヘッダーなど」までにする
    <div className="mx-auto flex w-full max-w-[calc(100dvh_-_23rem)] min-w-[280px] flex-col gap-2">
      <TimeBar timeLeft={timeLeft} started={phase !== "ready"} />
      <FeverBar gauge={feverGauge} feverLeft={feverLeft} />

      <div
        className={cn(
          "relative aspect-square w-full touch-none rounded-2xl bg-slate-300 p-(--gap) transition-shadow select-none [--gap:0.2rem] sm:[--gap:0.3rem]",
          // フィーバー中は盤面を金色に光らせる
          fever && "bg-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.8)]",
          phase === "over" && "pointer-events-none",
        )}
        style={{ "--cells": BOARD_SIZE } as CSSProperties}
        {...pointerHandlers}
      >
        <div
          ref={gridRef}
          className="grid size-full gap-(--gap)"
          style={{
            gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: CELL_COUNT }, (_, i) => (
            <div
              key={i}
              className={cn(
                "rounded-md",
                (Math.floor(i / BOARD_SIZE) + (i % BOARD_SIZE)) % 2 === 0 ? "bg-slate-100" : "bg-slate-200/80",
              )}
            />
          ))}
        </div>

        <div className="absolute inset-(--gap) overflow-hidden rounded-lg">
          {gems.map(({ gem, row, col }) => (
            <GemView
              key={gem.id}
              gem={gem}
              row={row}
              col={col}
              selected={selected?.row === row && selected?.col === col}
              drop={drops[gem.id]}
              created={createdIds.has(gem.id)}
              dimmed={phase === "over"}
            />
          ))}
          {clearing.map((c) => (
            <GemView key={`clearing-${c.gem.id}`} gem={c.gem} row={c.row} col={c.col} clearing />
          ))}
          {flashes.map((flash) => (
            <FlashView key={flash.id} flash={flash} />
          ))}
          {popups.map((popup) => (
            <PopupView key={popup.id} popup={popup} />
          ))}
        </div>

        {phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              宝石を入れ替えて3つそろえるとスタート
            </p>
          </div>
        )}

        {reshuffling && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-full bg-foreground/80 px-5 py-2.5 text-base font-extrabold text-background shadow-lg">
              動かせる手がないのでシャッフル!
            </p>
          </div>
        )}
      </div>

      <Legend />
    </div>
  );
}
