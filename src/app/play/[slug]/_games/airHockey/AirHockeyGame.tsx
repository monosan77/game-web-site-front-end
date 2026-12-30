"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  GOAL_POINTS_PER_MATCH,
  GOALS_TO_WIN,
  WIN_POINTS_PER_MATCH,
} from "@/app/play/[slug]/_games/airHockey/constants";
import { OPPONENTS, opponentAt } from "@/app/play/[slug]/_games/airHockey/opponents";
import { useAirHockey } from "@/app/play/[slug]/_games/airHockey/useAirHockey";

export function AirHockeyGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers, handleNextMatch } = useAirHockey(canvasRef, props);
  const opponent = opponentAt(hud.match);
  const playing = hud.phase === "playing" && !props.paused;

  return (
    // 縦長の台が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 2/3 までにする。
    // 自分のゴールが画面の外に出ると守れないので、スマホでも高さに合わせて絞る（台の下の説明は画面の外に出てもよい）。
    // 引く高さは、台より上の表示（外枠のヘッダー・スコア・対戦の行）と余白。スマホは外枠の余白が小さく、
    // 高さの低い画面では外枠の表示が詰まる（short）ぶん、引く高さを小さくする
    <div className="mx-auto flex w-full max-w-[max(240px,calc((100dvh_-_16rem)*0.667))] flex-col gap-2 max-sm:max-w-[max(240px,calc((100dvh_-_14rem)*0.667))] short:max-w-[max(240px,calc((100dvh_-_10.5rem)*0.667))] short:max-sm:max-w-[max(240px,calc((100dvh_-_10.5rem)*0.667))]">
      <div className="flex items-center justify-between gap-2 text-sm font-bold">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-primary">対戦 {hud.match}</span>
          <span className="truncate text-xs text-muted-foreground">
            相手: {opponent.name}
            {hud.match > OPPONENTS.length && "（最強）"}
          </span>
        </div>
        <span
          className="flex shrink-0 items-center gap-1.5 tabular-nums"
          role="img"
          aria-label={`あなた ${hud.playerGoals} 点、CPU ${hud.cpuGoals} 点`}
        >
          <span className="text-xs text-muted-foreground">あなた</span>
          <span className="text-lg font-extrabold text-blue-600">{hud.playerGoals}</span>
          <span className="text-muted-foreground">-</span>
          <span className="text-lg font-extrabold text-rose-600">{hud.cpuGoals}</span>
          <span className="text-xs text-muted-foreground">CPU</span>
        </span>
      </div>

      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none",
          // プレイ中は PC のマウスカーソルを隠し、マレットに集中できるようにする
          playing && "pointer-fine:cursor-none",
          hud.phase === "over" && hud.result && "animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="エアホッケーの台"
          className="block aspect-[2/3] w-full rounded-xl"
        />

        {/* 対戦の始まり（2戦目から）。表示して消える */}
        {hud.match > 1 && hud.phase === "playing" && hud.playerGoals + hud.cpuGoals === 0 && (
          <div
            key={hud.match}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <div className="flex flex-col items-center rounded-2xl bg-foreground/75 px-6 py-3 shadow-lg">
              <span className="text-base font-extrabold tracking-[0.3em] text-white/80">対戦 {hud.match}</span>
              <span className="text-3xl font-extrabold text-white">{opponent.name}</span>
            </div>
          </div>
        )}

        {hud.phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 top-[36%] flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              <span className="hidden pointer-fine:inline">クリック / 矢印キーでスタート</span>
              <span className="pointer-fine:hidden">青いマレットをなぞってスタート</span>
            </p>
          </div>
        )}

        {hud.result && (
          <div aria-live="polite" className="absolute inset-0 flex items-center justify-center">
            <div
              className={cn(
                "flex min-w-[60%] animate-result-pop flex-col items-center gap-1 rounded-2xl px-6 py-4 text-white shadow-lg motion-reduce:animate-none",
                hud.result.outcome === "lose" ? "bg-rose-600/90" : "bg-foreground/85",
              )}
            >
              <span className="text-3xl font-extrabold tracking-widest">
                {hud.result.outcome === "win" ? "WIN!" : "LOSE"}
              </span>
              <span className="text-sm font-bold tabular-nums">
                あなた {hud.playerGoals} - {hud.cpuGoals} CPU
              </span>
              {hud.result.goalPoints > 0 && (
                <span className="text-sm font-bold tabular-nums">ゴール +{hud.result.goalPoints.toLocaleString()}</span>
              )}
              {hud.result.outcome === "win" && (
                <>
                  <span className="text-sm font-bold tabular-nums">
                    勝ち点 +{hud.result.winPoints.toLocaleString()}
                  </span>
                  <Button className="mt-2" onClick={handleNextMatch} autoFocus>
                    次の対戦へ
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground">
        {GOALS_TO_WIN}点先取 ・ ゴール +{(GOAL_POINTS_PER_MATCH * hud.match).toLocaleString()} ・ 勝つと +
        {(WIN_POINTS_PER_MATCH * hud.match).toLocaleString()}
      </p>
    </div>
  );
}
