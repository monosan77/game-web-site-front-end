"use client";

import { useRef, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsDown, RotateCcw, RotateCw } from "lucide-react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HoldButton } from "@/app/play/[slug]/_games/HoldButton";
import { useBlockDrop, type BlockDropAction } from "@/app/play/[slug]/_games/blockDrop/useBlockDrop";

const ICON_SIZE = 24;

const TOUCH_BUTTONS: { action: BlockDropAction; label: string; icon: ReactNode }[] = [
  { action: "hold", label: "ホールド", icon: <span className="text-xs font-extrabold">HOLD</span> },
  { action: "left", label: "左へ移動", icon: <ChevronLeft size={ICON_SIZE} strokeWidth={3} /> },
  { action: "softDrop", label: "速く落とす", icon: <ChevronDown size={ICON_SIZE} strokeWidth={3} /> },
  { action: "right", label: "右へ移動", icon: <ChevronRight size={ICON_SIZE} strokeWidth={3} /> },
  { action: "rotateLeft", label: "左に回す", icon: <RotateCcw size={ICON_SIZE - 2} strokeWidth={2.5} /> },
  { action: "rotateRight", label: "右に回す", icon: <RotateCw size={ICON_SIZE - 2} strokeWidth={2.5} /> },
  { action: "hardDrop", label: "一気に落とす", icon: <ChevronsDown size={ICON_SIZE} strokeWidth={3} /> },
];

export function BlockDropGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { phase, press, release, startGame } = useBlockDrop(canvasRef, props);

  return (
    // 盤面（横 17 : 縦 20）が画面の高さに収まるよう、幅を「(画面の高さ − ヘッダーなど) × 17/20」までにする。
    // スマホは下に操作ボタンが並ぶぶん、さらに引く
    <div className="mx-auto flex w-full max-w-[calc((100dvh_-_18rem)*0.85)] min-w-[280px] flex-col gap-3 pointer-coarse:max-w-[calc((100dvh_-_22rem)*0.85)]">
      <div
        className="relative w-full touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none sm:p-2"
        onPointerDown={startGame}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ブロックドロップの盤面"
          className="block aspect-[17/20] w-full rounded-xl"
        />

        {phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[30%] flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              <span className="hidden pointer-fine:inline">キーを押してスタート</span>
              <span className="pointer-fine:hidden">タップしてスタート</span>
            </p>
          </div>
        )}
      </div>

      {/* スマホ用の操作ボタン。左右と速く落とすは押している間続く */}
      <div className="grid grid-cols-7 gap-1.5 pointer-fine:hidden">
        {TOUCH_BUTTONS.map(({ action, label, icon }) => (
          <HoldButton
            key={action}
            label={label}
            onPress={() => press(action)}
            onRelease={() => release(action)}
            className="h-14"
          >
            {icon}
          </HoldButton>
        ))}
      </div>
    </div>
  );
}
