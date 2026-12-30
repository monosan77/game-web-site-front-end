"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { TurnIndicator, type TurnSide } from "@/app/play/[slug]/_games/TurnIndicator";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { BONUS_MOVES, BONUS_POINTS, SIZE, WIN_POINTS_PER_MATCH } from "@/app/play/[slug]/_games/gomoku/constants";
import { BLACK, WHITE, type Board, type Color } from "@/app/play/[slug]/_games/gomoku/logic";
import { OPPONENTS, opponentAt } from "@/app/play/[slug]/_games/gomoku/opponents";
import { playPreview } from "@/app/play/[slug]/_games/gomoku/sounds";
import { CPU, PLAYER, useGomoku } from "@/app/play/[slug]/_games/gomoku/useGomoku";

const COLOR_NAMES: Record<Color, string> = { 1: "黒", 2: "白" };
// 星（盤の目印の点）
const STAR_POINTS = [
  [3, 3],
  [3, 9],
  [6, 6],
  [9, 3],
  [9, 9],
];

function Stone({ color, ghost, className }: { color: Color; ghost?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block aspect-square w-full rounded-full",
        color === BLACK
          ? "bg-[radial-gradient(circle_at_35%_30%,#64748b,#0f172a_60%)] shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
          : "bg-[radial-gradient(circle_at_35%_30%,#ffffff,#e2e8f0_70%)] shadow-[0_1px_2px_rgba(0,0,0,0.4)]",
        ghost && "opacity-45 shadow-none",
        className,
      )}
    />
  );
}

function countStones(board: Board, color: Color): number {
  return board.reduce<number>((sum, cell) => sum + (cell === color ? 1 : 0), 0);
}

// マスの中心（盤の線の交点）の座標。SVG の座標は1マスを1とする
function center(index: number): [number, number] {
  return [(index % SIZE) + 0.5, Math.floor(index / SIZE) + 0.5];
}

export function GomokuGame(props: GameProps) {
  const { mode, phase, match, board, turn, lastMove, winLine, result, wins, handleStart, handleCell, handleNextMatch } =
    useGomoku(props);
  // タッチでは1回目のタップで仮に置き、同じ場所をもう一度タップで決める（小さなマスの押し間違いを防ぐ）。
  // 盤が変わったら（どちらかが打ったら）仮の石は消える
  const [pending, setPending] = useState<{ index: number; board: Board } | null>(null);
  const pointerTypeRef = useRef<string | null>(null);
  const pendingIndex = pending?.board === board ? pending.index : null;

  const opponent = opponentAt(match);
  const endless = match > OPPONENTS.length;
  const myTurn = phase === "playing" && turn !== null && (mode === "pvp" || turn === PLAYER);
  // 2人対戦: 奇数局は 1P が黒（先手）、偶数局は 2P が黒
  const blackName = match % 2 === 1 ? "1P" : "2P";
  const whiteName = match % 2 === 1 ? "2P" : "1P";
  const nameOf = (color: Color) =>
    mode === "pvp" ? (color === BLACK ? blackName : whiteName) : color === PLAYER ? "あなた" : "CPU";

  const handleClick = (index: number) => {
    if (!myTurn || board[index] !== 0) return;
    const pointerType = pointerTypeRef.current;
    pointerTypeRef.current = null;
    // マウス・キーボードはすぐに置く
    if (pointerType === null || pointerType === "mouse" || pendingIndex === index) {
      setPending(null);
      handleCell(index);
      return;
    }
    setPending({ index, board });
    playPreview();
  };

  const sides: [TurnSide, TurnSide] =
    mode === "pvp"
      ? [
          {
            label: `${blackName}（黒）`,
            mark: <Stone color={BLACK} className="size-7" />,
            value: `${wins[blackName === "1P" ? 0 : 1]}勝`,
          },
          {
            label: `${whiteName}（白）`,
            mark: <Stone color={WHITE} className="size-7" />,
            value: `${wins[whiteName === "1P" ? 0 : 1]}勝`,
          },
        ]
      : [
          {
            label: "あなた",
            mark: <Stone color={PLAYER} className="size-7" />,
            value: `${countStones(board, PLAYER)}手`,
          },
          { label: "CPU", mark: <Stone color={CPU} className="size-7" />, value: `${countStones(board, CPU)}手` },
        ];

  const winEnds = winLine ? [center(winLine[0]), center(winLine[winLine.length - 1])] : null;

  return (
    // PC・タブレットでは盤面全体が画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う
    <div className="mx-auto flex w-full max-w-[max(280px,calc(100dvh_-_17rem))] flex-col gap-2 pointer-coarse:max-sm:max-w-none">
      <div className="flex h-5 items-baseline gap-2 text-sm font-bold">
        {mode === "cpu" && (
          <>
            <span className="text-primary">対戦 {match}</span>
            <span className="text-xs text-muted-foreground">
              相手: {opponent.name}
              {endless && "（最強）"}
            </span>
          </>
        )}
        {mode === "pvp" && (
          <>
            <span className="text-primary">第 {match} 局</span>
            <span className="text-xs text-muted-foreground">2人で対戦（ランキングなし）</span>
          </>
        )}
        {mode === null && <span className="text-primary">五目並べ</span>}
      </div>

      <TurnIndicator
        sides={sides}
        active={phase !== "playing" || turn === null ? null : turn === BLACK ? 0 : 1}
        activeNote={mode === "cpu" ? ["の番", " 考え中…"] : ["の番", "の番"]}
      />

      <div
        className={cn(
          "relative isolate w-full rounded-2xl bg-amber-700 p-1.5 select-none",
          phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        onPointerDown={(event) => {
          pointerTypeRef.current = event.pointerType;
          primeAudio();
        }}
        onPointerUp={() => primeAudio()}
      >
        <div className="relative aspect-square w-full rounded-xl bg-[linear-gradient(135deg,#f3cf8a,#e2b264)]">
          {/* 盤の線と星。マスの中心（交点）に石を置く */}
          <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full">
            {Array.from({ length: SIZE }, (_, i) => (
              <g key={i} stroke="#7c4a1e" strokeWidth={0.04}>
                <line x1={0.5} y1={i + 0.5} x2={SIZE - 0.5} y2={i + 0.5} />
                <line x1={i + 0.5} y1={0.5} x2={i + 0.5} y2={SIZE - 0.5} />
              </g>
            ))}
            {STAR_POINTS.map(([row, col]) => (
              <circle key={`${row}-${col}`} cx={col + 0.5} cy={row + 0.5} r={0.1} fill="#7c4a1e" />
            ))}
          </svg>

          <div
            role="group"
            aria-label="五目並べの盤面"
            className="absolute inset-0 grid"
            style={{
              gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${SIZE}, minmax(0, 1fr))`,
            }}
          >
            {board.map((cell, index) => {
              const row = Math.floor(index / SIZE);
              const col = index % SIZE;
              const open = myTurn && cell === 0;
              const isLast = lastMove === index;
              const inLine = winLine?.includes(index) ?? false;
              const label = `${row + 1}行${col + 1}列 ${cell === 0 ? "空き" : COLOR_NAMES[cell]}`;
              return (
                <button
                  key={index}
                  type="button"
                  aria-label={label}
                  disabled={!open}
                  onClick={() => handleClick(index)}
                  className={cn(
                    "group relative flex items-center justify-center p-[6%] outline-none",
                    open && "cursor-pointer",
                  )}
                >
                  {cell !== 0 && (
                    <Stone
                      color={cell}
                      className={cn(
                        isLast && "animate-block-place motion-reduce:animate-none",
                        inLine && "ring-2 ring-rose-500 ring-offset-1 ring-offset-transparent",
                      )}
                    />
                  )}
                  {cell === 0 && pendingIndex === index && turn !== null && (
                    <Stone color={turn} ghost className="opacity-70 ring-2 ring-primary" />
                  )}
                  {/* マウスでは、置ける交点に薄い石を出す */}
                  {open && pendingIndex !== index && turn !== null && (
                    <span className="hidden size-full group-hover:block group-focus-visible:block">
                      <Stone color={turn} ghost />
                    </span>
                  )}
                  {isLast && !inLine && (
                    <span aria-hidden className="absolute size-[22%] rounded-full bg-rose-500 shadow-sm" />
                  )}
                </button>
              );
            })}
          </div>

          {/* 5つ並んだ石をつなぐ線 */}
          {winEnds && (
            <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className="pointer-events-none absolute inset-0 size-full">
              <line
                x1={winEnds[0][0]}
                y1={winEnds[0][1]}
                x2={winEnds[1][0]}
                y2={winEnds[1][1]}
                stroke="#f43f5e"
                strokeOpacity={0.85}
                strokeWidth={0.18}
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>

        {/* モードを選ぶ */}
        {phase === "menu" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-foreground/30">
            <div className="flex w-[78%] max-w-xs animate-result-pop flex-col items-center gap-3 rounded-2xl bg-background px-5 py-5 shadow-lg motion-reduce:animate-none">
              <span className="text-lg font-extrabold">モードを選ぶ</span>
              <Button size="lg" className="w-full" onClick={() => handleStart("cpu")} autoFocus>
                CPU と勝ち抜き
              </Button>
              <span className="-mt-2 text-center text-xs text-muted-foreground">
                勝つと次は強い相手。ランキングあり
              </span>
              <Button size="lg" variant="outline" className="w-full" onClick={() => handleStart("pvp")}>
                2人で対戦
              </Button>
              <span className="-mt-2 text-center text-xs text-muted-foreground">1台で交互に打つ。ランキングなし</span>
            </div>
          </div>
        )}

        {/* 対局の始まり（2局目から）。表示して消える */}
        {match > 1 && phase === "playing" && lastMove === null && (
          <div
            key={match}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-10 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <div className="flex flex-col items-center rounded-2xl bg-foreground/75 px-6 py-3 shadow-lg">
              <span className="text-base font-extrabold tracking-[0.3em] text-white/80">
                {mode === "cpu" ? `対戦 ${match}` : `第 ${match} 局`}
              </span>
              <span className="text-3xl font-extrabold text-white">
                {mode === "cpu" ? opponent.name : `先手 ${blackName}`}
              </span>
            </div>
          </div>
        )}

        {result && (
          <div aria-live="polite" className="absolute inset-0 z-10 flex items-center justify-center">
            <div
              className={cn(
                "flex min-w-[60%] animate-result-pop flex-col items-center gap-1 rounded-2xl px-6 py-4 text-white shadow-lg motion-reduce:animate-none",
                phase === "over" ? "bg-rose-600/90" : "bg-foreground/85",
              )}
            >
              <span className="text-3xl font-extrabold tracking-widest">
                {mode === "pvp"
                  ? result.winner === null
                    ? "DRAW"
                    : `${nameOf(result.winner)} の勝ち!`
                  : result.winner === PLAYER
                    ? "WIN!"
                    : result.winner === null
                      ? "DRAW"
                      : "LOSE"}
              </span>
              {result.points && (
                <>
                  <span className="text-sm font-bold tabular-nums">勝ち点 +{result.points.win.toLocaleString()}</span>
                  <span className="text-sm font-bold tabular-nums">
                    早勝ち（{result.points.moves}手）+{result.points.bonus.toLocaleString()}
                  </span>
                </>
              )}
              {result.winner === null && <span className="text-sm font-bold">盤が埋まったので引き分け</span>}
              {phase === "matchEnd" && (
                <Button className="mt-2" onClick={handleNextMatch} autoFocus>
                  {mode === "pvp" ? "もう1局（先手交代）" : "次の対戦へ"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground">
        {mode === "pvp"
          ? "縦・横・斜めに5つ並べたら勝ち"
          : mode === "cpu" && lastMove !== null
            ? `勝つと ${(WIN_POINTS_PER_MATCH * match).toLocaleString()} ＋（${BONUS_MOVES} − 手数）× ${BONUS_POINTS} 点`
            : "あなたは黒（先手）。縦・横・斜めに5つ並べたら勝ち"}
      </p>
    </div>
  );
}
