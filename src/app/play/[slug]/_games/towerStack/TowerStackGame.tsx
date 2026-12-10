"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useTowerStack } from "@/app/play/[slug]/_games/towerStack/useTowerStack";

export function TowerStackGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { phase, pointerHandlers } = useTowerStack(canvasRef, props);

  return (
    // 縦長の画面が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 3/4 までにする
    <div className="mx-auto w-full max-w-[max(240px,calc((100dvh_-_15rem)*0.75))] max-sm:max-w-[max(240px,calc((100dvh_-_13rem)*0.75))] short:max-w-[max(240px,calc((100dvh_-_10rem)*0.75))] short:max-sm:max-w-[max(240px,calc((100dvh_-_10rem)*0.75))]">
      <div
        className={cn(
          "relative w-full cursor-pointer touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none [-webkit-touch-callout:none]",
          phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="タワー積みの画面"
          className="block aspect-[3/4] w-full rounded-xl"
        />
      </div>
    </div>
  );
}
