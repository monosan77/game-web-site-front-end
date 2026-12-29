"use client";

import { useRef, type CSSProperties } from "react";
import { Flame, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridPointer } from "@/app/play/[slug]/_games/useGridPointer";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  FEVER_GAUGE_MAX,
  FEVER_SCORE_MULTIPLIER,
  FEVER_SECONDS,
  TIME_LIMIT,
  TIME_WARNING,
} from "@/app/play/[slug]/_games/jewelMatch/constants";
import { CELL_SIZE, GemBody, GemView, cellTransform } from "@/app/play/[slug]/_games/jewelMatch/GemView";
import { BOARD_SIZE, type Gem } from "@/app/play/[slug]/_games/jewelMatch/logic";
import { useJewelMatch, type Burst, type Flash, type Popup } from "@/app/play/[slug]/_games/jewelMatch/useJewelMatch";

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
        flash.round
          ? "rounded-[40%] bg-[radial-gradient(circle,#fff7d6_0%,#fbbf24_55%,transparent_75%)]"
          : "rounded-lg bg-white shadow-[0_0_18px_6px_rgba(255,255,255,0.75)]",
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
          "font-extrabold whitespace-nowrap motion-reduce:animate-none",
          popup.big
            ? "animate-clear-score bg-gradient-to-b from-yellow-200 to-amber-400 bg-clip-text text-4xl text-transparent drop-shadow-[0_2px_0_rgba(30,27,75,0.9)] [-webkit-text-stroke:1px_rgba(120,53,15,0.6)]"
            : "animate-score-gain text-base text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
        )}
      >
        {popup.text}
      </span>
    </div>
  );
}

// 消えた宝石から広がる光の輪と、飛び散る粒
function BurstView({ burst }: { burst: Burst }) {
  return (
    <div
      className="pointer-events-none absolute z-20 flex items-center justify-center motion-reduce:hidden"
      style={{ top: 0, left: 0, width: CELL_SIZE, height: CELL_SIZE, transform: cellTransform(burst.row, burst.col) }}
    >
      <span
        className="absolute size-[80%] animate-dot-burst rounded-full border-[3px]"
        style={{ borderColor: burst.color, boxShadow: `0 0 10px ${burst.color}`, "--burst": 1.8 } as CSSProperties}
      />
      {burst.sparks.map((spark, i) => (
        <span
          key={i}
          className="absolute size-[16%] animate-drop-spark rounded-full"
          style={
            {
              background: burst.color,
              boxShadow: `0 0 6px ${burst.color}`,
              "--sx": `${spark.sx}%`,
              "--sy": `${spark.sy}%`,
            } as CSSProperties
          }
        />
      ))}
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
    bursts,
    impact,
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
          // 夜空のような濃い色の台。宝石の色と光を引き立てる
          "relative aspect-square w-full touch-none rounded-2xl bg-gradient-to-b from-indigo-950 via-slate-900 to-indigo-950 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition-shadow select-none [--gap:0.2rem] sm:[--gap:0.3rem]",
          // フィーバー中は盤面を金色に光らせる
          fever &&
            "from-amber-900 via-rose-950 to-amber-900 shadow-[0_0_28px_rgba(251,191,36,0.85),inset_0_0_0_2px_rgba(252,211,77,0.9)]",
          impact === "shake" && "animate-shake motion-reduce:animate-none",
          impact === "bump" && "animate-board-bump motion-reduce:animate-none",
          phase === "over" && "pointer-events-none",
        )}
        style={{ "--cells": BOARD_SIZE } as CSSProperties}
        {...pointerHandlers}
        // スマホでは指を離したときでないと音を鳴らせるようにならないので、押したときと離したときの両方で呼ぶ
        onPointerDown={(event) => {
          primeAudio();
          pointerHandlers.onPointerDown(event);
        }}
        onPointerUp={() => {
          primeAudio();
          pointerHandlers.onPointerUp();
        }}
      >
        {/* iPhone の Safari は、aspect-square の要素の中で height: 100% を余白ごと計算し、下がはみ出す。
            上下左右の位置で大きさを決める */}
        <div
          ref={gridRef}
          className="absolute inset-(--gap) grid gap-(--gap)"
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
                (Math.floor(i / BOARD_SIZE) + (i % BOARD_SIZE)) % 2 === 0 ? "bg-white/[0.09]" : "bg-white/[0.04]",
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
          {bursts.map((burst) => (
            <BurstView key={burst.id} burst={burst} />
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
