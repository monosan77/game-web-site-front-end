"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { BALLS } from "@/app/play/[slug]/_games/pinball/constants";
import { usePinball } from "@/app/play/[slug]/_games/pinball/usePinball";

export function PinballGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers } = usePinball(canvasRef, props);

  return (
    // 縦長の台が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 2/3 までにする（エアホッケーと同じ）。
    // フリッパーが画面の外に出ると遊べないので、スマホでも高さに合わせて絞る
    <div className="mx-auto flex w-full max-w-[max(240px,calc((100dvh_-_16rem)*0.667))] flex-col gap-2 max-sm:max-w-[max(240px,calc((100dvh_-_14rem)*0.667))] short:max-w-[max(240px,calc((100dvh_-_10.5rem)*0.667))] short:max-sm:max-w-[max(240px,calc((100dvh_-_10.5rem)*0.667))]">
      <div className="flex items-center justify-between gap-2 text-sm font-bold">
        <span className="flex items-center gap-1.5" role="img" aria-label={`残りの玉 ${hud.balls}`}>
          <span className="text-xs text-muted-foreground">玉</span>
          {Array.from({ length: BALLS }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={cn(
                "size-3 rounded-full",
                i < hud.balls ? "bg-slate-400 shadow-[inset_-2px_-2px_0_rgba(0,0,0,0.25)]" : "bg-slate-200",
              )}
            />
          ))}
        </span>
        <span className="flex items-baseline gap-1">
          <span className="text-xs text-muted-foreground">倍率</span>
          <span className={cn("text-lg font-extrabold tabular-nums", hud.multiplier > 1 && "text-amber-500")}>
            ×{hud.multiplier}
          </span>
        </span>
      </div>

      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-slate-800 p-1.5 select-none",
          hud.phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ピンボールの台"
          className="block aspect-[2/3] w-full rounded-xl"
        />
      </div>
    </div>
  );
}
