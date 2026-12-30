"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Lightbulb, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Text } from "@/components/ui/Text";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  COLS,
  HINT_PENALTY_SECONDS,
  MIN_TILE_ASPECT,
  MISTAKE_PENALTY_SECONDS,
  RING_RATIO,
  ROWS,
  SHUFFLE_PENALTY_SECONDS,
  TILE_ASPECT,
} from "@/app/play/[slug]/_games/nikakudori/constants";
import { EMPTY, PLAY_CELLS, colOf, corners, rowOf } from "@/app/play/[slug]/_games/nikakudori/logic";
import { TILE_KINDS } from "@/app/play/[slug]/_games/nikakudori/tiles";
import { useNikakudori } from "@/app/play/[slug]/_games/nikakudori/useNikakudori";

// 盤面の下に残す高さ（操作説明と余白）
const BOTTOM_RESERVE = 64;
// 高さに合わせて牌を縮めるときの、牌の幅の最小（これより小さくはせず、ページを縦に送る）
const MIN_TILE_WIDTH = 28;

type Layout = {
  portrait: boolean;
  tileW: number;
  tileH: number;
  ring: number;
  width: number;
  height: number;
};

// 盤面の大きさを決める。縦長の画面では行と列を入れかえて、全体を一度に見せる。
// 幅いっぱいに使い、高さが足りなければまず牌を少し平たくし、それでも足りなければ幅も絞る。
// 牌の幅は MIN_TILE_WIDTH より小さくしない（スマホの横向きなど。そのときはページを縦に送る）
function computeLayout(width: number, availableHeight: number, portrait: boolean): Layout {
  const rows = portrait ? COLS : ROWS;
  const cols = portrait ? ROWS : COLS;
  let tileW = width / (cols + 2 * RING_RATIO);
  let tileH = tileW * TILE_ASPECT;
  const fitH = (availableHeight - 2 * tileW * RING_RATIO) / rows;
  if (tileH > fitH) {
    tileH = Math.max(tileW * MIN_TILE_ASPECT, fitH);
    if (tileH > fitH) {
      const fitW = availableHeight / (rows * MIN_TILE_ASPECT + 2 * RING_RATIO);
      tileW = Math.max(Math.min(tileW, MIN_TILE_WIDTH), fitW);
      tileH = tileW * MIN_TILE_ASPECT;
    }
  }
  const ring = tileW * RING_RATIO;
  return { portrait, tileW, tileH, ring, width: cols * tileW + 2 * ring, height: rows * tileH + 2 * ring };
}

// 盤面のマス（外側の1周を含む）の表示上の行・列
function displayPosition(cell: number, portrait: boolean) {
  const row = rowOf(cell);
  const col = colOf(cell);
  return portrait ? { row: col, col: row } : { row, col };
}

// 表示上の行・列の中心（外側の1周は ring の幅）
function center(index: number, count: number, size: number, ring: number) {
  if (index === 0) return ring / 2;
  if (index === count + 1) return ring + count * size + ring / 2;
  return ring + (index - 1) * size + size / 2;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function useBoardLayout() {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const portrait = window.innerWidth < window.innerHeight;
      const available = Math.max(240, window.innerHeight - top - BOTTOM_RESERVE);
      setLayout(computeLayout(rect.width, available, portrait));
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

export function NikakudoriGame(props: GameProps) {
  const {
    phase,
    tiles,
    selected,
    counts,
    hint,
    match,
    miss,
    notice,
    elapsed,
    result,
    remaining,
    total,
    start,
    select,
    showHint,
  } = useNikakudori(props);
  const { ref, layout } = useBoardLayout();

  const seconds = Math.floor(elapsed / 1000);
  const hidden = phase === "ready" || props.paused;
  const playing = phase === "playing";
  const penalty =
    counts.mistakes * MISTAKE_PENALTY_SECONDS +
    counts.hints * HINT_PENALTY_SECONDS +
    counts.shuffles * SHUFFLE_PENALTY_SECONDS;

  return (
    <div className="flex w-full flex-col gap-2 short:gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm whitespace-nowrap max-sm:text-xs">
        <span className="flex items-baseline gap-3 text-muted-foreground max-sm:gap-2">
          <span>
            タイム <span className="font-bold text-foreground tabular-nums">{formatTime(seconds)}</span>
            {penalty > 0 && <span className="text-red-600 tabular-nums"> +{formatTime(penalty)}</span>}
          </span>
          <span className={cn(counts.mistakes > 0 && "text-red-600")}>
            ミス <span className="font-bold tabular-nums">{counts.mistakes}</span>
          </span>
          <span>
            のこり{" "}
            <span className="font-bold text-foreground tabular-nums">
              {remaining}/{total}
            </span>
          </span>
        </span>
        <button
          type="button"
          onClick={showHint}
          disabled={!playing || hint !== null}
          className="flex h-8 items-center gap-1 rounded-full bg-muted px-3 text-xs font-bold transition-colors hover:bg-muted/70 disabled:opacity-40"
        >
          <Lightbulb className="size-4 text-amber-500" />
          ヒント（+{HINT_PENALTY_SECONDS}秒）
          <span className="hidden font-normal opacity-60 pointer-fine:inline">H</span>
        </button>
      </div>

      {/* data-measuring: 盤面の大きさを測り終えるまで（GamePlayView が下の説明文を隠しておく） */}
      <div ref={ref} className="relative w-full select-none" data-measuring={layout ? undefined : ""}>
        {layout && (
          <div
            role="group"
            aria-label="二角取りの盤面"
            className="relative isolate mx-auto rounded-2xl bg-emerald-800 shadow-inner"
            style={{ width: layout.width, height: layout.height }}
          >
            {PLAY_CELLS.map((cell) => {
              const kind = tiles[cell];
              const vanishing = match !== null && match.cells.includes(cell);
              if (kind === EMPTY && !vanishing) return null;
              const shownKind = kind === EMPTY ? (match?.kind ?? 0) : kind;
              const position = displayPosition(cell, layout.portrait);
              const style: CSSProperties = {
                left: layout.ring + (position.col - 1) * layout.tileW,
                top: layout.ring + (position.row - 1) * layout.tileH,
                width: layout.tileW,
                height: layout.tileH,
              };
              const tileKind = TILE_KINDS[shownKind];
              const Icon = tileKind.icon;
              const isSelected = selected === cell;
              const isHint = hint !== null && hint.includes(cell);
              const isMiss = miss !== null && miss.cells.includes(cell);
              return (
                <button
                  key={vanishing ? `vanish-${match.key}-${cell}` : cell}
                  type="button"
                  aria-label={hidden ? "伏せた牌" : tileKind.name}
                  aria-pressed={isSelected}
                  // 画面の確認（Playwright）で盤面を読み取るための目印
                  data-cell={vanishing ? undefined : cell}
                  data-kind={vanishing || hidden ? undefined : kind}
                  disabled={vanishing || !playing}
                  onClick={() => select(cell)}
                  className={cn(
                    "absolute p-[1.5px] outline-none",
                    vanishing && "pointer-events-none z-10 animate-pair-clear motion-reduce:hidden",
                  )}
                  style={style}
                >
                  <span
                    key={isMiss ? `miss-${miss.key}` : "tile"}
                    className={cn(
                      "flex size-full items-center justify-center rounded-[18%] border border-amber-200/80 shadow-[0_2px_0_#b45309]",
                      hidden ? "bg-amber-100" : "bg-amber-50",
                      isHint && "animate-pulse bg-amber-200 motion-reduce:animate-none",
                      isSelected && "-translate-y-0.5 bg-sky-200 shadow-[0_3px_0_#0369a1] ring-2 ring-sky-500",
                      isMiss && "animate-shake bg-red-100 motion-reduce:animate-none",
                    )}
                  >
                    {!hidden && (
                      <Icon
                        aria-hidden
                        className={tileKind.color}
                        size={Math.min(layout.tileW, layout.tileH) * 0.62}
                        strokeWidth={2.25}
                      />
                    )}
                  </span>
                </button>
              );
            })}

            {match && (
              <svg
                key={match.key}
                aria-hidden
                className="pointer-events-none absolute inset-0 z-20 animate-link-line motion-reduce:hidden"
                width={layout.width}
                height={layout.height}
              >
                <polyline
                  points={corners(match.path)
                    .map((cell) => {
                      const position = displayPosition(cell, layout.portrait);
                      const x = center(position.col, layout.portrait ? ROWS : COLS, layout.tileW, layout.ring);
                      const y = center(position.row, layout.portrait ? COLS : ROWS, layout.tileH, layout.ring);
                      return `${x},${y}`;
                    })
                    .join(" ")}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={Math.max(3, layout.tileW * 0.12)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            {phase === "ready" && (
              <div className="absolute inset-0 z-30 flex items-center justify-center p-4">
                <div className="flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-background px-6 py-5 text-center shadow-xl">
                  <Text variant="subheading" as="h2">
                    同じ絵柄の2枚をつないで消そう
                  </Text>
                  <Text variant="label" tone="muted" className="font-normal">
                    曲がりが2回までの線でつながれば消せます。全部消すまでのタイムで競います（ミスは +
                    {MISTAKE_PENALTY_SECONDS}秒）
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

            {notice && (
              <div
                key={notice.key}
                className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center"
              >
                <span className="animate-stage-banner rounded-full bg-slate-900/85 px-5 py-2 text-sm font-bold text-white motion-reduce:animate-none">
                  {notice.text}（+{SHUFFLE_PENALTY_SECONDS}秒）
                </span>
              </div>
            )}

            {phase === "cleared" && result && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
                <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-background px-6 py-4 text-center shadow-xl motion-reduce:animate-none">
                  <span className="text-2xl font-extrabold text-primary">クリア！</span>
                  <span className="text-sm text-muted-foreground">
                    タイム <span className="font-bold text-foreground">{formatTime(result.seconds)}</span>
                    {result.total > result.seconds && ` ＋ ${formatTime(result.total - result.seconds)}`}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ミス {counts.mistakes} 回・ヒント {counts.hints} 回・シャッフル {counts.shuffles} 回
                  </span>
                  <span className="text-lg font-extrabold tabular-nums">{result.score.toLocaleString()} 点</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
