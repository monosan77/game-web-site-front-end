"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useBubbleShooter } from "@/app/play/[slug]/_games/bubbleShooter/useBubbleShooter";

export function BubbleShooterGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { phase, pointerHandlers } = useBubbleShooter(canvasRef, props);

  return (
    // 縦長の盤面が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 8/11 までにする
    <div className="mx-auto w-full max-w-[max(240px,calc((100dvh_-_15rem)*0.727))] max-sm:max-w-[max(240px,calc((100dvh_-_13rem)*0.727))] short:max-w-[max(240px,calc((100dvh_-_10rem)*0.727))] short:max-sm:max-w-[max(240px,calc((100dvh_-_10rem)*0.727))]">
      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-indigo-200 p-1.5 select-none",
          phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="バブルシューターの盤面"
          className="block aspect-[8/11] w-full rounded-xl"
        />
      </div>
    </div>
  );
}
