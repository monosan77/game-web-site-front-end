"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { MAX_LEVEL } from "@/app/play/[slug]/_games/maruttoMerge/constants";
import { drawCreature } from "@/app/play/[slug]/_games/maruttoMerge/draw";
import { useMaruttoMerge } from "@/app/play/[slug]/_games/maruttoMerge/useMaruttoMerge";

// 育つ順番の表（11段階を小さく並べる）。まだ作っていない段階は薄く出す
const CHART_CELL = 28;

function GrowthChart({ bestLevel }: { bestLevel: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = CHART_CELL * MAX_LEVEL * ratio;
    canvas.height = CHART_CELL * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, CHART_CELL * MAX_LEVEL, CHART_CELL);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      // 小さい段階ほど小さく描き、順に大きくなるのが分かるようにする
      const r = 6 + (level - 1) * 0.75;
      const x = CHART_CELL * (level - 0.5);
      drawCreature(ctx, level, x, CHART_CELL / 2, r, 0, level <= Math.max(bestLevel, 5) ? 1 : 0.3);
    }
  }, [bestLevel]);
  return (
    <canvas
      ref={canvasRef}
      aria-label={`育つ順番（いちばん大きく育てたのは ${bestLevel} 段階目）`}
      role="img"
      className="block w-full"
      style={{ aspectRatio: `${MAX_LEVEL} / 1` }}
    />
  );
}

export function MaruttoMergeGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers } = useMaruttoMerge(canvasRef, props);

  return (
    // 縦長の箱が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 7/9 までにする。
    // 下の育つ順番の表は画面の外に出てもよい
    <div className="mx-auto flex w-full max-w-[max(240px,calc((100dvh_-_15rem)*0.778))] flex-col gap-2 max-sm:max-w-[max(240px,calc((100dvh_-_13rem)*0.778))] short:max-w-[max(240px,calc((100dvh_-_10rem)*0.778))] short:max-sm:max-w-[max(240px,calc((100dvh_-_10rem)*0.778))]">
      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-orange-200 p-1.5 select-none",
          hud.phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="まるっとマージの箱"
          className="block aspect-[7/9] w-full rounded-xl"
        />
      </div>
      <GrowthChart bestLevel={hud.bestLevel} />
    </div>
  );
}
