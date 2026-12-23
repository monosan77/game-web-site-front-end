"use client";

import { Play, Swords } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { MOVE_LIMIT, SIZE, WIN_CAPTURES } from "@/app/play/[slug]/_games/hasamiShogi/constants";
import { Piece } from "@/app/play/[slug]/_games/hasamiShogi/Piece";
import { useHasamiShogi } from "@/app/play/[slug]/_games/hasamiShogi/useHasamiShogi";

const CELLS = Array.from({ length: SIZE * SIZE }, (_, i) => i);
// 星（目印の点）を打つ交点: 3・6 本目の線の交わるところ
const STARS = [3, 6].flatMap((r) => [3, 6].map((c) => ({ r, c })));

const LOSE_TEXT = {
  captured: `${WIN_CAPTURES}枚取られた…`,
  limit: `${MOVE_LIMIT}手で取った数が少なかった…`,
  stuck: "動かせる駒がなくなった…",
};

// 駒台: 取った駒（相手の駒）を並べる
function Stand({ side, count, label }: { side: 1 | 2; count: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[5.5rem] shrink-0 text-xs font-bold whitespace-nowrap text-muted-foreground">{label}</span>
      <div className="flex h-8 flex-1 items-center gap-0.5 rounded-md bg-[linear-gradient(180deg,#8a5a2b,#6b4220)] px-1.5 shadow-inner">
        {Array.from({ length: WIN_CAPTURES }, (_, i) => (
          <span key={i} className={cn("size-6 transition-opacity", i < count ? "opacity-100" : "opacity-15")}>
            <Piece side={side === 1 ? 2 : 1} small />
          </span>
        ))}
      </div>
      <span className="w-9 text-right text-sm font-black tabular-nums" data-testid={`taken-${side}`}>
        {count}/{WIN_CAPTURES}
      </span>
    </div>
  );
}

export function HasamiShogiGame(props: GameProps) {
  const { state, targets, start, tap } = useHasamiShogi(props);
  const { phase, board, selected, lastMove, vanishing } = state;
  // 取られて消えていく駒の持ち主（直前に指した側の相手）
  const vanishingSide = lastMove && board[lastMove.to] === 1 ? 2 : 1;

  const message =
    phase === "ready"
      ? "あなたは「歩」。先手です"
      : phase === "player"
        ? selected === null
          ? "あなたの番：動かす駒を選んでください"
          : "動かすマスを選んでください"
        : phase === "cpu"
          ? "相手が考え中…"
          : phase === "won"
            ? `勝ち！ +${state.gained.toLocaleString()}点`
            : phase === "draw"
              ? "引き分け。もう一度対戦します"
              : `負け… ${state.reason ? LOSE_TEXT[state.reason] : ""}`;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2 select-none" data-phase={phase}>
      <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2 shadow-sm ring-1 ring-border">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          <Swords className="size-4 text-primary" />
          レベル <span className="text-lg font-black tabular-nums">{state.level}</span>
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {state.wins}勝 ・ {state.moves}/{MOVE_LIMIT}手
        </span>
      </div>

      <Stand side={2} count={state.taken[2]} label="相手が取った" />

      <div className="relative rounded-xl bg-[linear-gradient(135deg,#7a4a1f,#5a3414)] p-1.5 shadow-lg">
        <div
          className="relative grid rounded-md bg-[radial-gradient(130%_100%_at_30%_20%,#f3d08f_0%,#e2b166_55%,#cd9748_100%)]"
          style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
        >
          {/* 木目 */}
          <div className="pointer-events-none absolute inset-0 rounded-md bg-[repeating-linear-gradient(100deg,rgba(120,70,20,0.07)_0px,rgba(120,70,20,0.07)_2px,transparent_2px,transparent_11px)]" />
          {STARS.map(({ r, c }) => (
            <span
              key={`${r}-${c}`}
              className="pointer-events-none absolute z-10 size-1.5 -translate-1/2 rounded-full bg-[#3b230d]"
              style={{ left: `${(c / SIZE) * 100}%`, top: `${(r / SIZE) * 100}%` }}
            />
          ))}
          {CELLS.map((cell) => {
            const value = board[cell];
            const isTarget = targets.includes(cell);
            const isLast = lastMove !== null && (lastMove.to === cell || lastMove.from === cell);
            const isVanishing = vanishing.includes(cell);
            return (
              <button
                key={cell}
                type="button"
                onClick={() => tap(cell)}
                aria-label={`${Math.floor(cell / SIZE) + 1}段${(cell % SIZE) + 1}筋${value === 1 ? " 歩" : value === 2 ? " と" : ""}`}
                data-cell={cell}
                data-piece={value}
                className={cn(
                  "relative flex aspect-square items-center justify-center border-[#5a3414]/70",
                  cell % SIZE !== SIZE - 1 && "border-r",
                  cell < SIZE * (SIZE - 1) && "border-b",
                  isLast && "bg-[#fff3c4]/45",
                  phase === "player" && value === 1 && "cursor-pointer",
                  isTarget && "cursor-pointer",
                )}
              >
                {isTarget && <span className="size-[28%] rounded-full bg-emerald-600/55 ring-2 ring-emerald-50/70" />}
                {value !== 0 && (
                  <span
                    className={cn(
                      "flex size-full items-center justify-center transition-transform duration-150",
                      selected === cell && "-translate-y-1 scale-110",
                    )}
                  >
                    <Piece side={value as 1 | 2} />
                  </span>
                )}
                {selected === cell && (
                  <span className="pointer-events-none absolute inset-0.5 rounded-sm outline-2 outline-amber-300" />
                )}
                {isVanishing && value === 0 && (
                  <span className="absolute inset-0 flex animate-[piece-vanish_420ms_ease-in_forwards] items-center justify-center">
                    <Piece side={vanishingSide} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-black/35 backdrop-blur-[1px]">
            <p className="rounded-full bg-white/90 px-4 py-1 text-sm font-bold">相手の駒を縦か横にはさんで取ろう</p>
            <Button size="lg" onClick={start}>
              <Play className="size-[18px]" />
              スタート
            </Button>
          </div>
        )}
        {(phase === "won" || phase === "draw" || phase === "over") && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={cn(
                "animate-result-pop rounded-2xl px-6 py-3 text-center shadow-xl ring-2 motion-reduce:animate-none",
                phase === "won"
                  ? "bg-amber-50 text-amber-700 ring-amber-400"
                  : phase === "draw"
                    ? "bg-white text-slate-700 ring-slate-300"
                    : "bg-white text-rose-600 ring-rose-300",
              )}
            >
              <p className="text-3xl font-black">
                {phase === "won" ? "勝ち！" : phase === "draw" ? "引き分け" : "負け…"}
              </p>
              {phase === "won" && (
                <p className="text-sm font-bold">
                  +{state.gained.toLocaleString()}点 ・ 次はレベル{state.level + 1}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <Stand side={1} count={state.taken[1]} label="あなたが取った" />

      <p
        className={cn(
          "min-h-5 text-center text-sm font-bold",
          phase === "over" ? "text-rose-600" : phase === "won" ? "text-amber-600" : "text-foreground",
        )}
        aria-live="polite"
      >
        {message}
      </p>
    </div>
  );
}
