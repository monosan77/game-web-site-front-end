"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { Text } from "@/components/ui/Text";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useGridRect, type GridRect } from "@/app/play/[slug]/_games/useGridRect";
import {
  COLS,
  NUMBER_COLORS,
  POINTS_PER_CELL,
  ROWS,
  TARGET,
  TIME_BONUS_PER_SECOND,
  TIME_LIMIT,
  WARNING_SECONDS,
} from "@/app/play/[slug]/_games/makeTen/constants";
import { CELL_COUNT } from "@/app/play/[slug]/_games/makeTen/logic";
import { useMakeTen, type EndReason } from "@/app/play/[slug]/_games/makeTen/useMakeTen";

// 盤面の下に残す高さ（操作説明と余白）
const BOTTOM_RESERVE = 64;
// マスの大きさの最小（これより小さくはせず、ページを縦に送る）
const MIN_CELL = 26;
// マスの大きさの最大
const MAX_CELL = 56;
const PADDING = 8;

type Layout = { landscape: boolean; cell: number; rows: number; cols: number };

// 横長の画面では行と列を入れかえる。幅と画面の高さの両方に収まる大きさにする
function computeLayout(width: number, availableHeight: number, landscape: boolean): Layout {
  const rows = landscape ? COLS : ROWS;
  const cols = landscape ? ROWS : COLS;
  const fit = Math.min((width - 2 * PADDING) / cols, (availableHeight - 2 * PADDING) / rows);
  const cell = Math.floor(Math.min(MAX_CELL, Math.max(MIN_CELL, fit)));
  return { landscape, cell, rows, cols };
}

// 画面の向きの範囲 ⇔ 盤面の向き（縦長）の範囲。入れかえは対角線で折り返すだけなので、行き来は同じ式
const swapRect = (rect: GridRect, landscape: boolean): GridRect =>
  landscape ? { top: rect.left, left: rect.top, bottom: rect.right, right: rect.bottom } : rect;

function useBoardLayout() {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const landscape = window.innerWidth >= window.innerHeight;
      const available = Math.max(240, window.innerHeight - top - BOTTOM_RESERVE);
      setLayout(computeLayout(rect.width, available, landscape));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return { ref, layout };
}

const END_TITLES: Record<EndReason, string> = {
  timeUp: "タイムアップ！",
  allCleared: "全部消した！",
  noMoves: "もう消せません",
};

export function MakeTenGame(props: GameProps) {
  const {
    phase,
    board,
    selection,
    selectionSum,
    score,
    vanish,
    miss,
    timeLeft,
    result,
    remaining,
    start,
    onStart,
    onChange,
    onEnd,
  } = useMakeTen(props);
  const { ref, layout } = useBoardLayout();
  const boardRef = useRef<HTMLDivElement>(null);
  const landscape = layout?.landscape ?? false;
  const handlers = useGridRect({
    rows: layout?.rows ?? ROWS,
    cols: layout?.cols ?? COLS,
    targetRef: boardRef,
    onStart: () => onStart(),
    onChange: (rect) => onChange(swapRect(rect, landscape)),
    onEnd: (rect, canceled) => onEnd(swapRect(rect, landscape), canceled),
  });

  const seconds = Math.ceil(timeLeft / 1000);
  const hidden = phase === "ready" || props.paused;
  const warning = phase === "playing" && seconds <= WARNING_SECONDS;
  const shown = selection && swapRect(selection, landscape);

  return (
    <div className="flex w-full flex-col gap-2 short:gap-1.5">
      <div className="mx-auto flex w-full max-w-md items-center gap-3 text-sm whitespace-nowrap">
        <span
          className={cn("flex items-center gap-1 font-bold tabular-nums", warning ? "text-red-600" : "text-foreground")}
        >
          <Timer className="size-4" />
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-[width] duration-100", warning ? "bg-red-500" : "bg-primary")}
            style={{ width: `${(timeLeft / (TIME_LIMIT * 1000)) * 100}%` }}
          />
        </div>
        <span className="text-muted-foreground">
          のこり{" "}
          <span className="font-bold text-foreground tabular-nums">
            {remaining}/{CELL_COUNT}
          </span>
        </span>
      </div>

      {/* data-measuring: 盤面の大きさを測り終えるまで（GamePlayView が下の説明文を隠しておく） */}
      <div ref={ref} className="relative w-full select-none" data-measuring={layout ? undefined : ""}>
        {layout && (
          <div
            className="relative mx-auto rounded-2xl bg-amber-50 shadow-inner ring-1 ring-amber-200"
            style={{ width: layout.cols * layout.cell + 2 * PADDING, padding: PADDING }}
          >
            <div
              ref={boardRef}
              role="group"
              aria-label="10をつくるの盤面"
              className="relative touch-none"
              style={{ width: layout.cols * layout.cell, height: layout.rows * layout.cell }}
              {...handlers}
            >
              {board.map((value, index) => {
                const vanishAt = vanish ? vanish.cells.indexOf(index) : -1;
                if (value === 0 && vanishAt < 0) return null;
                const shownValue = value === 0 ? vanish!.values[vanishAt] : value;
                const row = Math.floor(index / COLS);
                const col = index % COLS;
                const style: CSSProperties = {
                  left: (landscape ? row : col) * layout.cell,
                  top: (landscape ? col : row) * layout.cell,
                  width: layout.cell,
                  height: layout.cell,
                };
                return (
                  <div
                    key={vanishAt >= 0 ? `vanish-${vanish!.key}-${index}` : index}
                    // 画面の確認（Playwright）で盤面を読み取るための目印
                    data-cell={vanishAt >= 0 || hidden ? undefined : index}
                    data-value={vanishAt >= 0 || hidden ? undefined : value}
                    className={cn(
                      "pointer-events-none absolute p-[2px]",
                      vanishAt >= 0 && "z-10 animate-gem-clear motion-reduce:hidden",
                    )}
                    style={style}
                  >
                    <div
                      className={cn(
                        "flex size-full items-center justify-center rounded-full font-extrabold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.18)]",
                        hidden ? "bg-amber-200" : NUMBER_COLORS[shownValue],
                      )}
                      style={{ fontSize: layout.cell * 0.5 }}
                    >
                      {!hidden && shownValue}
                    </div>
                  </div>
                );
              })}

              {shown && (
                <div
                  className={cn(
                    "pointer-events-none absolute z-20 rounded-lg border-[3px]",
                    selectionSum === TARGET
                      ? "border-emerald-500 bg-emerald-400/25"
                      : selectionSum > TARGET
                        ? "border-red-500 bg-red-400/15"
                        : "border-sky-500 bg-sky-400/15",
                  )}
                  style={{
                    left: shown.left * layout.cell,
                    top: shown.top * layout.cell,
                    width: (shown.right - shown.left + 1) * layout.cell,
                    height: (shown.bottom - shown.top + 1) * layout.cell,
                  }}
                >
                  <span
                    className={cn(
                      "absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full px-2 text-sm font-extrabold text-white tabular-nums shadow",
                      selectionSum === TARGET ? "bg-emerald-600" : selectionSum > TARGET ? "bg-red-600" : "bg-sky-600",
                    )}
                  >
                    {selectionSum}
                  </span>
                </div>
              )}

              {miss && !shown && (
                <div
                  key={`miss-${miss.key}`}
                  aria-hidden
                  className="pointer-events-none absolute z-20 animate-shake rounded-lg border-[3px] border-red-500 bg-red-400/15 motion-reduce:animate-none"
                  style={(() => {
                    const rect = swapRect(miss.rect, landscape);
                    return {
                      left: rect.left * layout.cell,
                      top: rect.top * layout.cell,
                      width: (rect.right - rect.left + 1) * layout.cell,
                      height: (rect.bottom - rect.top + 1) * layout.cell,
                    };
                  })()}
                />
              )}

              {vanish && (
                <span
                  key={`points-${vanish.key}`}
                  aria-hidden
                  className="pointer-events-none absolute z-30 animate-score-gain text-lg font-extrabold text-emerald-600"
                  style={(() => {
                    const index = vanish.cells[0];
                    const row = Math.floor(index / COLS);
                    const col = index % COLS;
                    return {
                      left: (landscape ? row : col) * layout.cell,
                      top: (landscape ? col : row) * layout.cell - layout.cell * 0.4,
                    };
                  })()}
                >
                  +{vanish.points}
                </span>
              )}

              {phase === "ready" && (
                <div className="absolute inset-0 z-30 flex items-center justify-center p-4">
                  <div className="flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-background px-6 py-5 text-center shadow-xl">
                    <Text variant="subheading" as="h2">
                      合計10になるように囲んで消そう
                    </Text>
                    <Text variant="label" tone="muted" className="font-normal">
                      なぞって四角く囲み、中の数字の合計がちょうど {TARGET} なら消えます。{TIME_LIMIT / 60}
                      分でいくつ消せるか（1個 {POINTS_PER_CELL} 点）
                    </Text>
                    <button
                      type="button"
                      onClick={start}
                      className="flex h-11 items-center gap-2 rounded-full bg-primary px-8 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <Play className="size-5 fill-current" />
                      スタート
                    </button>
                  </div>
                </div>
              )}

              {phase === "over" && result && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
                  <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-background px-6 py-4 text-center shadow-xl motion-reduce:animate-none">
                    <span className="text-2xl font-extrabold text-primary">{END_TITLES[result.reason]}</span>
                    <span className="text-sm text-muted-foreground">
                      消した数 <span className="font-bold text-foreground">{CELL_COUNT - remaining}</span> 個
                    </span>
                    {result.bonus > 0 && (
                      <span className="text-sm text-muted-foreground">
                        残り時間ボーナス（1秒 {TIME_BONUS_PER_SECOND} 点） +{result.bonus}
                      </span>
                    )}
                    <span className="text-lg font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
