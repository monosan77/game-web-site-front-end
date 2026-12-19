"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsDown, RotateCcw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HoldButton } from "@/app/play/[slug]/_games/HoldButton";
import { BELOW_BOARD_POINTER, BELOW_BOARD_TOUCH, MAX_CELL_PX } from "@/app/play/[slug]/_games/blockDrop/constants";
import { CELL, fieldSize, type FieldLayout } from "@/app/play/[slug]/_games/blockDrop/draw";
import { useBlockDrop, type BlockDropAction } from "@/app/play/[slug]/_games/blockDrop/useBlockDrop";

const ICON_SIZE = 24;
// 盤面のまわりの枠の太さ（px。下の p-1.5 と合わせる）
const FRAME_PADDING = 6;
// 画面がとても小さくても、1マスはこれより小さくしない（px）
const MIN_CELL_PX = 12;
const LAYOUTS: FieldLayout[] = ["side", "top"];

type TouchButton = { action: BlockDropAction; label: string; icon: ReactNode; primary?: boolean };

// 左の親指で HOLD と移動、右の親指で回転と一気に落とす。間を空けて押し間違いを減らす
const LEFT_BUTTONS: TouchButton[] = [
  { action: "hold", label: "ホールド", icon: <span className="text-xs font-extrabold">HOLD</span> },
  { action: "left", label: "左へ移動", icon: <ChevronLeft size={ICON_SIZE} strokeWidth={3} /> },
  { action: "softDrop", label: "速く落とす", icon: <ChevronDown size={ICON_SIZE} strokeWidth={3} /> },
  { action: "right", label: "右へ移動", icon: <ChevronRight size={ICON_SIZE} strokeWidth={3} /> },
];
const RIGHT_BUTTONS: TouchButton[] = [
  { action: "rotateLeft", label: "左に回す", icon: <RotateCcw size={ICON_SIZE - 2} strokeWidth={2.5} /> },
  { action: "rotateRight", label: "右に回す", icon: <RotateCw size={ICON_SIZE - 2} strokeWidth={2.5} /> },
  {
    action: "hardDrop",
    label: "一気に落とす",
    icon: <ChevronsDown size={ICON_SIZE} strokeWidth={3} />,
    primary: true,
  },
];

type BoardFit = { layout: FieldLayout; width: number; height: number };

// 画面の残りの高さと幅から、1マスがいちばん大きくなる配置と大きさを選ぶ。
// スマホは盤面の下に操作ボタンを、PC は操作の説明文を残す（スマホの説明文はスクロールで見る）
function useBoardFit(containerRef: RefObject<HTMLDivElement | null>): BoardFit | null {
  const [fit, setFit] = useState<BoardFit | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function update() {
      const rect = container!.getBoundingClientRect();
      const top = rect.top + window.scrollY + FRAME_PADDING;
      const touch = window.matchMedia("(pointer: coarse)").matches;
      const availableHeight =
        window.innerHeight - top - FRAME_PADDING - (touch ? BELOW_BOARD_TOUCH : BELOW_BOARD_POINTER);
      const availableWidth = rect.width - FRAME_PADDING * 2;

      let best: { layout: FieldLayout; cell: number } | null = null;
      for (const layout of LAYOUTS) {
        const field = fieldSize(layout);
        const cell = Math.min(
          (availableWidth / field.width) * CELL,
          (availableHeight / field.height) * CELL,
          MAX_CELL_PX,
        );
        if (!best || cell > best.cell + 0.01) best = { layout, cell };
      }
      const cell = Math.max(best!.cell, MIN_CELL_PX);
      const field = fieldSize(best!.layout);
      const next = {
        layout: best!.layout,
        width: Math.floor((field.width / CELL) * cell),
        height: Math.floor((field.height / CELL) * cell),
      };
      setFit((prev) =>
        prev && prev.layout === next.layout && prev.width === next.width && prev.height === next.height ? prev : next,
      );
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [containerRef]);

  return fit;
}

export function BlockDropGame(props: GameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fit = useBoardFit(containerRef);
  const { phase, press, release, startGame } = useBlockDrop(canvasRef, fit?.layout ?? "side", props);

  function renderButtons(buttons: TouchButton[]) {
    return buttons.map(({ action, label, icon, primary }) => (
      <HoldButton
        key={action}
        label={label}
        onPress={() => press(action)}
        onRelease={() => release(action)}
        className={cn(
          "h-14 flex-1",
          primary &&
            "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_rgba(15,23,42,0.3)] active:bg-primary/85",
        )}
      >
        {icon}
      </HoldButton>
    ));
  }

  return (
    <div ref={containerRef} className="flex w-full flex-col items-center gap-3">
      <div
        className="relative touch-none overflow-hidden rounded-2xl bg-slate-300 p-1.5 select-none"
        style={fit ? { width: fit.width + FRAME_PADDING * 2 } : { visibility: "hidden" }}
        onPointerDown={startGame}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ブロックドロップの盤面"
          className="block rounded-xl"
          style={fit ? { width: fit.width, height: fit.height } : undefined}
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
      <div className="flex w-full gap-4 pointer-fine:hidden">
        <div className="flex flex-[4] gap-1.5">{renderButtons(LEFT_BUTTONS)}</div>
        <div className="flex flex-[3] gap-1.5">{renderButtons(RIGHT_BUTTONS)}</div>
      </div>
    </div>
  );
}
