import { useEffect, useRef, type PointerEvent } from "react";
import type { Direction } from "@/app/play/[slug]/_games/types";

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

// スワイプとみなす最小の移動距離（px）
const SWIPE_THRESHOLD = 24;

// 矢印キー / WASD での方向入力
export function useKeyboardDirection(onDirection: (direction: Direction) => void) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // 入力欄（ログインモーダルなど）への入力は操作として扱わない
      const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if (isTyping || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const direction = KEY_DIRECTIONS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!direction) {
        return;
      }
      // 矢印キーでページがスクロールしないようにする
      event.preventDefault();
      onDirection(direction);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onDirection]);
}

type SwipeOptions = {
  // true なら指を離さずに続けて別方向へスワイプできる（スネークなど）。false なら1回のスワイプで1回だけ
  continuous?: boolean;
};

// スワイプ（マウスのドラッグも含む）での方向入力。対象の要素に props を渡し、要素には touch-none を付ける
export function useSwipeDirection(
  onDirection: (direction: Direction) => void,
  { continuous = false }: SwipeOptions = {},
) {
  const startRef = useRef<{ x: number; y: number } | null>(null);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // 盤面の上に重ねたボタン（難易度の選択など）の操作はスワイプとして扱わない
    // （ポインターを捕捉するとボタンのクリックが発生しなくなるため）
    if (event.target instanceof Element && event.target.closest("button")) {
      return;
    }
    // 要素の外に指が出ても移動を受け取り続ける
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY };
  }

  // 指を離すのを待たず、一定距離動いた時点で方向を決める
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const start = startRef.current;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) {
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      onDirection(dx > 0 ? "right" : "left");
    } else {
      onDirection(dy > 0 ? "down" : "up");
    }
    startRef.current = continuous ? { x: event.clientX, y: event.clientY } : null;
  }

  function onPointerEnd() {
    startRef.current = null;
  }

  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd };
}
