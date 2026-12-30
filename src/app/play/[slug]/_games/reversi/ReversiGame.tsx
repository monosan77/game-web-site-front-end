"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { TurnIndicator } from "@/app/play/[slug]/_games/TurnIndicator";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { DIFF_POINTS, SIZE, WIN_POINTS_PER_MATCH } from "@/app/play/[slug]/_games/reversi/constants";
import { BLACK, CPU, PLAYER, canPlace, countStones, type Color } from "@/app/play/[slug]/_games/reversi/logic";
import { OPPONENTS, opponentAt } from "@/app/play/[slug]/_games/reversi/opponents";
import { useReversi } from "@/app/play/[slug]/_games/reversi/useReversi";

// 石の色（Tailwind の slate-800 / slate-50）
const STONE_COLORS: Record<Color, string> = { 1: "#1e293b", 2: "#f8fafc" };
const COLOR_NAMES: Record<Color, string> = { 1: "黒", 2: "白" };

function Stone({ color, className, style }: { color: Color; className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block aspect-square w-full rounded-full",
        color === BLACK
          ? "shadow-[inset_0_-3px_0_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)]"
          : "shadow-[inset_0_-3px_0_rgba(148,163,184,0.7),0_1px_2px_rgba(0,0,0,0.3)]",
        className,
      )}
      style={{ background: STONE_COLORS[color], ...style }}
    />
  );
}

export function ReversiGame(props: GameProps) {
  const { match, board, turn, phase, lastMove, passed, result, handleCell, handleNextMatch } = useReversi(props);
  const opponent = opponentAt(match);
  const counts = countStones(board);
  const playerTurn = phase === "playing" && turn === PLAYER;
  const endless = match > OPPONENTS.length;

  return (
    // PC・タブレットでは盤面全体が画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う
    <div className="mx-auto flex w-full max-w-[max(280px,calc(100dvh_-_17rem))] flex-col gap-2 pointer-coarse:max-sm:max-w-none">
      <div className="flex items-baseline gap-2 text-sm font-bold">
        <span className="text-primary">対戦 {match}</span>
        <span className="text-xs text-muted-foreground">
          相手: {opponent.name}
          {endless && "（最強）"}
        </span>
      </div>

      <TurnIndicator
        sides={[
          { label: "あなた", mark: <Stone color={PLAYER} className="size-7" />, value: counts.black },
          { label: "CPU", mark: <Stone color={CPU} className="size-7" />, value: counts.white },
        ]}
        active={phase !== "playing" || turn === null ? null : turn === PLAYER ? 0 : 1}
        activeNote={["の番", " 考え中…"]}
      />

      <div
        className={cn(
          "relative isolate w-full rounded-2xl bg-slate-300 p-1.5 select-none",
          phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        onPointerDown={() => primeAudio()}
        onPointerUp={() => primeAudio()}
      >
        <div
          role="group"
          aria-label={`リバーシの盤面（あなた ${counts.black}、CPU ${counts.white}）`}
          className="grid aspect-square w-full gap-[2px] overflow-hidden rounded-xl bg-emerald-800 p-[2px]"
          style={{
            gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${SIZE}, minmax(0, 1fr))`,
          }}
        >
          {board.map((cell, index) => {
            const row = Math.floor(index / SIZE);
            const col = index % SIZE;
            const legal = playerTurn && cell === 0 && canPlace(board, index, PLAYER);
            const isLast = lastMove?.index === index;
            const flipDelay = lastMove?.flipDelays.get(index);
            const label = `${row + 1}行${col + 1}列 ${cell === 0 ? (legal ? "置ける" : "空き") : COLOR_NAMES[cell]}`;
            return (
              <button
                key={index}
                type="button"
                aria-label={label}
                disabled={!legal}
                onClick={() => handleCell(index)}
                className={cn(
                  "relative flex items-center justify-center rounded-[6%] bg-emerald-500 p-[9%] outline-none",
                  legal && "cursor-pointer hover:bg-emerald-400 focus-visible:bg-emerald-400",
                )}
              >
                {cell !== 0 && (
                  <Stone
                    // 返った石・置いた石は、手ごとに作り直して動きをやり直す
                    key={isLast || flipDelay !== undefined ? `${index}-${lastMove!.id}` : index}
                    color={cell}
                    className={cn(
                      isLast && "animate-block-place motion-reduce:animate-none",
                      flipDelay !== undefined && "animate-stone-flip motion-reduce:animate-none",
                    )}
                    style={
                      flipDelay !== undefined
                        ? ({
                            animationDelay: `${flipDelay}ms`,
                            "--stone-from": STONE_COLORS[cell === BLACK ? CPU : PLAYER],
                            "--stone-to": STONE_COLORS[cell],
                          } as CSSProperties)
                        : undefined
                    }
                  />
                )}
                {isLast && <span aria-hidden className="absolute size-[18%] rounded-full bg-rose-500 shadow-sm" />}
                {legal && <span aria-hidden className="size-[26%] rounded-full bg-emerald-900/35" />}
              </button>
            );
          })}
        </div>

        {/* 対戦の始まり（2戦目から）。表示して消える */}
        {match > 1 && phase === "playing" && (
          <div
            key={match}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-10 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            {/* 白い石の上でも読めるよう、暗い帯の上に出す */}
            <div className="flex flex-col items-center rounded-2xl bg-foreground/75 px-6 py-3 shadow-lg">
              <span className="text-base font-extrabold tracking-[0.3em] text-white/80">対戦 {match}</span>
              <span className="text-3xl font-extrabold text-white">{opponent.name}</span>
            </div>
          </div>
        )}

        {passed && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <span className="rounded-full bg-foreground/80 px-5 py-2 text-base font-bold text-background shadow-lg">
              {passed.color === PLAYER ? "置ける場所がないのでパス" : "CPU はパス"}
            </span>
          </div>
        )}

        {result && (
          <div aria-live="polite" className="absolute inset-0 z-10 flex items-center justify-center">
            <div
              className={cn(
                "flex min-w-[60%] animate-result-pop flex-col items-center gap-1 rounded-2xl px-6 py-4 text-white shadow-lg motion-reduce:animate-none",
                result.outcome === "lose" ? "bg-rose-600/90" : "bg-foreground/85",
              )}
            >
              <span className="text-3xl font-extrabold tracking-widest">
                {result.outcome === "win" ? "WIN!" : result.outcome === "draw" ? "DRAW" : "LOSE"}
              </span>
              <span className="text-sm font-bold tabular-nums">
                あなた {result.player} - {result.cpu} CPU
              </span>
              {result.outcome === "win" && (
                <>
                  <span className="text-sm font-bold tabular-nums">勝ち点 +{result.winPoints.toLocaleString()}</span>
                  <span className="text-sm font-bold tabular-nums">
                    石の差 {result.player - result.cpu} × {DIFF_POINTS} = +{result.diffPoints.toLocaleString()}
                  </span>
                </>
              )}
              {result.outcome === "draw" && <span className="text-sm font-bold">引き分けなので次へ進めます</span>}
              {phase === "matchEnd" && (
                <Button className="mt-2" onClick={handleNextMatch} autoFocus>
                  次の対戦へ
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground">
        {phase === "playing" && turn === PLAYER && lastMove === null
          ? "あなたは黒（先手）。点のあるマスに置けます"
          : `勝つと ${(WIN_POINTS_PER_MATCH * match).toLocaleString()} ＋ 石の差 × ${DIFF_POINTS} 点`}
      </p>
    </div>
  );
}
