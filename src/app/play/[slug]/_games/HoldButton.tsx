"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type HoldButtonProps = {
  // 押した瞬間（クリックを待たずに反応する）
  onPress: () => void;
  // 指を離した・ボタンの外に出た・操作が中断された
  onRelease?: () => void;
  label: string;
  className?: string;
  children: ReactNode;
};

// スマホで画面に出す操作ボタン。押した瞬間と離した瞬間を伝える（押しっぱなしの連続移動などはゲーム側で扱う）。
// 指を少しずらしても押したままの扱いにするため、ポインターを捕捉する
export function HoldButton({ onPress, onRelease, label, className, children }: HoldButtonProps) {
  const pressedRef = useRef(false);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pressedRef.current = true;
    onPress();
  }

  function handleRelease() {
    if (!pressedRef.current) {
      return;
    }
    pressedRef.current = false;
    onRelease?.();
  }

  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex touch-none items-center justify-center rounded-2xl bg-slate-200 text-foreground shadow-[inset_0_-3px_0_rgba(100,116,139,0.35)] select-none active:translate-y-px active:bg-slate-300 [-webkit-touch-callout:none]",
        className,
      )}
      onPointerDown={handlePointerDown}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      onLostPointerCapture={handleRelease}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  );
}
