"use client";

import { useRef } from "react";
import { Coins, Flag } from "lucide-react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { AREAS } from "@/app/play/[slug]/_games/endlessJump/constants";
import { useEndlessJump } from "@/app/play/[slug]/_games/endlessJump/useEndlessJump";

function areaName(area: number): string {
  return AREAS[area % AREAS.length].name;
}

export function EndlessJumpGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, started, over, pointerHandlers } = useEndlessJump(canvasRef, props);

  return (
    <div className="mx-auto flex w-full max-w-[calc((100dvh_-_19rem)*1.5)] min-w-[280px] flex-col gap-2">
      <div className="flex w-full items-center justify-between gap-3 text-sm font-bold tabular-nums">
        <span className="flex items-baseline gap-2">
          <span className="font-extrabold tracking-widest text-primary">AREA {hud.area + 1}</span>
          <span className="text-foreground">{areaName(hud.area)}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-foreground" role="group" aria-label="走った距離">
            <Flag size={15} />
            {hud.distance} m
          </span>
          <span className="flex items-center gap-1 text-amber-600" role="group" aria-label="コイン">
            <Coins size={15} />
            {hud.coins}
          </span>
        </span>
      </div>

      <div
        className="relative w-full touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none [-webkit-touch-callout:none] sm:p-2"
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="エンドレスジャンプの画面"
          className="block aspect-[3/2] w-full rounded-xl"
        />

        {/* エリア到達の演出。表示して消える */}
        {hud.area > 0 && (
          <div
            key={hud.area}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <span className="text-lg font-extrabold tracking-[0.3em] text-amber-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
              AREA {hud.area + 1}
            </span>
            <span className="text-4xl font-extrabold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
              {areaName(hud.area)}
            </span>
          </div>
        )}

        {!started && !over && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 top-[20%] flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              <span className="hidden pointer-fine:inline">スペース / クリックでジャンプしてスタート</span>
              <span className="pointer-fine:hidden">タップでジャンプしてスタート</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
