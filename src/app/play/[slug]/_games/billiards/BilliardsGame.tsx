"use client";

import { useRef } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HoldButton } from "@/app/play/[slug]/_games/HoldButton";
import { useBilliards } from "@/app/play/[slug]/_games/billiards/useBilliards";

export function BilliardsGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, power, horizontal, tableHandlers, powerHandlers, turn, maxMisses } = useBilliards(canvasRef, props);
  const aiming = hud.phase === "aim";

  return (
    // 台と下の操作の列が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーや操作の列」× 台の縦横比 までにする。
    // 横長の画面では台を横向きにして、大きく見せる
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-2",
        horizontal
          ? "max-w-[max(320px,calc((100dvh_-_19rem)*1.862))] short:max-w-[max(320px,calc((100dvh_-_13rem)*1.862))]"
          : "max-w-[max(240px,calc((100dvh_-_20rem)*0.537))] max-sm:max-w-[max(240px,calc((100dvh_-_18rem)*0.537))] short:max-w-[max(240px,calc((100dvh_-_14rem)*0.537))]",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-sm font-bold whitespace-nowrap">
        <span className="flex items-baseline gap-1">
          <span className="text-xs text-muted-foreground">ラック</span>
          <span className="text-lg font-extrabold tabular-nums">{hud.rack}</span>
        </span>
        <span className="flex items-center gap-1.5" aria-label={`ミス ${hud.misses} / ${maxMisses}`}>
          <span className="text-xs text-muted-foreground">ミス</span>
          {Array.from({ length: maxMisses }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={cn("size-3 rounded-full", i < hud.misses ? "bg-rose-500" : "bg-slate-200")}
            />
          ))}
        </span>
        <span className="flex items-baseline gap-1">
          <span className="text-xs text-muted-foreground">残り</span>
          <span className="tabular-nums">{hud.remaining}</span>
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
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ビリヤード台"
          className={cn(
            "block w-full cursor-crosshair rounded-xl",
            horizontal ? "aspect-[648/348]" : "aspect-[348/648]",
          )}
          {...tableHandlers}
        />
      </div>

      <div className="flex items-center gap-2">
        <HoldButton
          label="狙いを左に少し回す"
          onPress={() => turn(-1)}
          onRelease={() => turn(0)}
          className="size-11 shrink-0"
        >
          <RotateCcw className="size-5" />
        </HoldButton>
        <div
          role="slider"
          aria-label="打つ強さ（押して右へ引き、離すと打つ）"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(power * 100)}
          aria-disabled={!aiming}
          className={cn(
            "relative h-11 flex-1 touch-none overflow-hidden rounded-xl border-2 border-slate-300 bg-slate-100 select-none",
            aiming ? "cursor-pointer" : "opacity-50",
          )}
          {...powerHandlers}
        >
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
            style={{ width: `${power * 100}%` }}
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-bold whitespace-nowrap text-slate-600">
            {power > 0 ? `${Math.round(power * 100)}%` : aiming ? "右へ引いて離すと打つ" : "玉が止まるまで待つ"}
          </span>
        </div>
        <HoldButton
          label="狙いを右に少し回す"
          onPress={() => turn(1)}
          onRelease={() => turn(0)}
          className="size-11 shrink-0"
        >
          <RotateCw className="size-5" />
        </HoldButton>
      </div>
    </div>
  );
}
