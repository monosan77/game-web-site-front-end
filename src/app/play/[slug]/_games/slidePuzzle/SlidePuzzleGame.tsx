"use client";

import { useEffect, useId } from "react";
import { Footprints, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { SIZE_STORAGE_KEY, SIZES, SLIDE_MS } from "@/app/play/[slug]/_games/slidePuzzle/constants";
import type { Direction } from "@/app/play/[slug]/_games/slidePuzzle/logic";
import { PuzzleArtDefs, PuzzleArtPiece } from "@/app/play/[slug]/_games/slidePuzzle/PuzzleArt";
import { useSlidePuzzle } from "@/app/play/[slug]/_games/slidePuzzle/useSlidePuzzle";

const KEYS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function SlidePuzzleGame(props: GameProps) {
  const [storedSize, setStoredSize] = useStoredState(SIZE_STORAGE_KEY, 3);
  const initial = SIZES.some((item) => item.size === storedSize) ? storedSize : 3;
  const { phase, size, board, moves, elapsed, result, choose, start, tap, press } = useSlidePuzzle(props, initial);
  const artId = useId().replace(/:/g, "");
  const n = size;

  // 矢印キー
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const direction = KEYS[event.key];
      if (!direction || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      press(direction);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  // 番号 → 今あるマス
  const position = new Map(board.map((value, cell) => [value, cell]));
  const config = SIZES.find((item) => item.size === n) ?? SIZES[0];
  const values = Array.from({ length: n * n - 1 }, (_, i) => i + 1);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2 select-none">
      <PuzzleArtDefs id={artId} />
      <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2 shadow-sm ring-1 ring-border">
        <span className="text-sm font-bold">
          {n}×{n} <span className="text-muted-foreground">{config.name}</span>
        </span>
        <span className="flex items-center gap-3 text-sm font-black tabular-nums">
          <span className="flex items-center gap-1">
            <Timer className="size-4 text-primary" />
            {clock(elapsed)}
          </span>
          <span className="flex items-center gap-1" data-testid="moves">
            <Footprints className="size-4 text-primary" />
            {moves}手
          </span>
        </span>
      </div>

      <div className="rounded-2xl bg-[linear-gradient(145deg,#3b3f6e,#22254a)] p-2 shadow-xl">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#151733]"
          data-phase={phase}
          data-board={board.join(",")}
          data-size={n}
        >
          {values.map((value) => {
            const cell = position.get(value) ?? 0;
            const home = value - 1;
            const correct = cell === home;
            return (
              <button
                key={`${n}-${value}`}
                type="button"
                onClick={() => tap(cell)}
                aria-label={`パネル ${value}`}
                data-cell={cell}
                className="absolute p-[1.5px] transition-transform ease-out motion-reduce:transition-none"
                style={{
                  width: `${100 / n}%`,
                  height: `${100 / n}%`,
                  transform: `translate(${(cell % n) * 100}%, ${Math.floor(cell / n) * 100}%)`,
                  transitionDuration: `${SLIDE_MS}ms`,
                }}
              >
                <span
                  className={cn(
                    "relative block size-full overflow-hidden rounded-[6px] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-2px_3px_rgba(0,0,0,0.35),0_2px_4px_rgba(0,0,0,0.45)]",
                    phase === "clear" && "rounded-none shadow-none transition-all duration-500",
                  )}
                >
                  <PuzzleArtPiece id={artId} n={n} home={home} />
                  {phase !== "clear" && (
                    <span
                      className={cn(
                        "absolute top-1 left-1 flex min-w-5 items-center justify-center rounded-full px-1 text-[11px] leading-5 font-black tabular-nums shadow",
                        correct ? "bg-emerald-400 text-emerald-950" : "bg-white/85 text-slate-900",
                      )}
                    >
                      {value}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          {/* そろったら、最後の1枚（右下）も入れて、絵を完成させる */}
          {phase === "clear" && (
            <span
              className="pointer-events-none absolute animate-[fade-in_500ms_ease-out_both]"
              style={{
                width: `${100 / n}%`,
                height: `${100 / n}%`,
                left: `${100 - 100 / n}%`,
                top: `${100 - 100 / n}%`,
              }}
            >
              <PuzzleArtPiece id={artId} n={n} home={n * n - 1} />
            </span>
          )}

          {props.paused && phase === "playing" && <div className="absolute inset-0 z-10 bg-[#151733]" />}

          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/45 p-4 backdrop-blur-[2px]">
              <p className="text-base font-black text-white drop-shadow">盤の大きさを選んでください</p>
              <div className="grid w-full max-w-xs grid-cols-3 gap-2">
                {SIZES.map((item) => (
                  <button
                    key={item.size}
                    type="button"
                    onClick={() => {
                      setStoredSize(item.size);
                      choose(item.size);
                    }}
                    aria-pressed={n === item.size}
                    className={cn(
                      "flex flex-col items-center rounded-lg px-1 py-1.5 ring-2 transition-colors",
                      n === item.size
                        ? "bg-amber-300 text-amber-950 ring-amber-100"
                        : "bg-white/90 text-foreground ring-transparent hover:bg-white",
                    )}
                  >
                    <span className="text-lg leading-tight font-black">
                      {item.size}×{item.size}
                    </span>
                    <span className="text-[11px] font-bold">{item.name}</span>
                  </button>
                ))}
              </div>
              <Button size="lg" onClick={start}>
                <Play className="size-[18px]" />
                スタート
              </Button>
            </div>
          )}

          {phase === "clear" && result && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center">
              <div className="animate-result-pop rounded-2xl bg-white/95 px-5 py-2.5 text-center shadow-xl ring-2 ring-amber-300 motion-reduce:animate-none">
                <p className="text-2xl font-black text-amber-600">そろった！</p>
                <p className="text-xs font-bold text-slate-600 tabular-nums">
                  {result.base.toLocaleString()} ＋ 時間 {result.time.toLocaleString()} ＋ 手数{" "}
                  {result.move.toLocaleString()}
                </p>
                <p className="text-lg font-black tabular-nums">{result.total.toLocaleString()}点</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="min-h-5 text-center text-sm font-bold" aria-live="polite">
        {phase === "ready"
          ? "大きさを選んで、スタート"
          : phase === "clear"
            ? `${clock(elapsed)}・${moves}手でそろえた！`
            : "左上から 1, 2, 3 … の順に、元の絵に戻そう"}
      </p>
    </div>
  );
}
