"use client";

import { useRef } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { LIVES } from "@/app/play/[slug]/_games/starShooter/constants";
import { ITEM_TYPES } from "@/app/play/[slug]/_games/starShooter/items";
import { stageName } from "@/app/play/[slug]/_games/starShooter/stages";
import { useStarShooter, type ShooterHud } from "@/app/play/[slug]/_games/starShooter/useStarShooter";
import { WEAPONS } from "@/app/play/[slug]/_games/starShooter/weapons";

// 盤面の上に出す情報（ステージ・今の武器・ライフ）
function ShooterStatus({ hud }: { hud: ShooterHud }) {
  const weapon = WEAPONS[hud.weapon];
  return (
    <div className="flex w-full items-center justify-between gap-3 text-sm">
      <span className="flex items-baseline gap-2 truncate">
        <span className="font-extrabold tracking-widest text-primary">STAGE {hud.stage}</span>
        <span className="truncate font-bold text-foreground">{stageName(hud.stage)}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span
          key={hud.weapon}
          className="animate-tile-pop rounded-full px-2.5 py-0.5 text-xs font-extrabold text-slate-900 motion-reduce:animate-none"
          style={{ backgroundColor: weapon.color }}
          role="img"
          aria-label={`武器 ${weapon.label}`}
        >
          {weapon.symbol} {weapon.label}
        </span>
        {hud.barrier && (
          <span
            className="rounded-full px-2 py-0.5 text-xs font-extrabold text-slate-900"
            style={{ backgroundColor: ITEM_TYPES.barrier.color }}
            role="img"
            aria-label="バリアあり"
          >
            {ITEM_TYPES.barrier.symbol}
          </span>
        )}
        <span className="flex items-center gap-0.5" role="img" aria-label={`ライフ ${hud.lives}`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart
              key={i}
              size={18}
              className={i < hud.lives ? "fill-rose-500 text-rose-500" : "fill-transparent text-slate-300"}
            />
          ))}
        </span>
      </span>
    </div>
  );
}

export function StarShooterGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers } = useStarShooter(canvasRef, props);
  const playing = hud.phase !== "ready" && hud.phase !== "over" && !props.paused;

  return (
    // 縦長の盤面が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 3/4 までにする
    <div className="mx-auto flex w-full max-w-[calc((100dvh_-_17rem)*0.75)] min-w-[280px] flex-col gap-2">
      <ShooterStatus hud={hud} />

      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none sm:p-2",
          // プレイ中は PC のマウスカーソルを隠し、自機に集中できるようにする
          playing && "pointer-fine:cursor-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="スターシューターの画面"
          className="block aspect-[3/4] w-full rounded-xl"
        />

        {/* ステージ到達の演出。表示して消える */}
        {hud.stage > 1 && (
          <div
            key={hud.stage}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <span className="text-lg font-extrabold tracking-[0.3em] text-sky-300 drop-shadow">STAGE {hud.stage}</span>
            <span className="text-4xl font-extrabold text-white drop-shadow-[0_2px_6px_rgba(15,23,42,0.9)]">
              {stageName(hud.stage)}
            </span>
          </div>
        )}

        {/* ボスの出現 */}
        {hud.bossName && (
          <div
            key={`boss-${hud.stage}`}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center gap-2 motion-reduce:hidden"
          >
            <span className="border-y-2 border-rose-500 bg-rose-950/60 px-8 py-1 text-3xl font-black tracking-[0.3em] text-rose-400">
              WARNING
            </span>
            <span className="text-xl font-extrabold text-white drop-shadow-[0_2px_6px_rgba(15,23,42,0.9)]">
              {hud.bossName}
            </span>
          </div>
        )}

        {hud.phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[22%] flex justify-center">
            <p className="rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-slate-800 shadow-lg">
              <span className="hidden pointer-fine:inline">クリック / 矢印キーでスタート</span>
              <span className="pointer-fine:hidden">なぞってスタート</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
