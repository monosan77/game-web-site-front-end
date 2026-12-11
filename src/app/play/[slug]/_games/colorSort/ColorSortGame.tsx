"use client";

import { useRef } from "react";
import { Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useColorSort } from "@/app/play/[slug]/_games/colorSort/useColorSort";

export function ColorSortGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers, undoMove } = useColorSort(canvasRef, props);

  return (
    // 縦長の画面と上の行が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 3/4 までにする
    <div className="mx-auto flex w-full max-w-[max(240px,calc((100dvh_-_18rem)*0.75))] flex-col gap-2 max-sm:max-w-[max(240px,calc((100dvh_-_16rem)*0.75))] short:max-w-[max(240px,calc((100dvh_-_13rem)*0.75))] short:max-sm:max-w-[max(240px,calc((100dvh_-_13rem)*0.75))]">
      <div className="flex items-center gap-3 text-sm">
        <span className="rounded-full bg-cyan-100 px-3 py-1 font-bold text-cyan-800">ステージ {hud.stage}</span>
        <span className="text-muted-foreground">
          手数 <span className="font-bold text-foreground tabular-nums">{hud.moves}</span>
          <span className="text-xs"> / めやす {hud.par}</span>
        </span>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={undoMove}
          disabled={!hud.canUndo || props.paused}
        >
          <Undo2 />
          1手もどす
        </Button>
      </div>
      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none [-webkit-touch-callout:none]",
          hud.phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="色水わけの画面"
          className="block aspect-[3/4] w-full cursor-pointer rounded-xl"
          {...pointerHandlers}
        />
      </div>
    </div>
  );
}
