import { useEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import type { Direction } from "@/app/play/[slug]/_games/types";

// スワイプとみなす最小の移動距離（マスの大きさに対する割合）
const SWIPE_THRESHOLD_RATIO = 0.35;
// 長押しとみなすまでの時間（ms）
const LONG_PRESS_MS = 400;

export type GridCell = { row: number; col: number };

type GridPointerOptions = {
  rows: number;
  cols: number;
  // マスの並んでいる要素。未指定ならハンドラーを渡した要素
  targetRef?: RefObject<HTMLElement | null>;
  // 動かさずに押して離したマス
  onTap: (cell: GridCell) => void;
  // 押したマスから、ある程度動かした方向（1回の操作で1回だけ）
  onSwipe?: (cell: GridCell, direction: Direction) => void;
  // 動かさずに押し続けたマス。発生したら、離したときの onTap は呼ばない
  onLongPress?: (cell: GridCell) => void;
  // マウスの右クリックで押したマス。指定するとブラウザの右クリックメニューを出さない
  onSecondaryTap?: (cell: GridCell) => void;
};

// マス目のゲーム（マッチ3・マインスイーパーなど）で、タップしたマスと、マスからのスワイプ・長押し・右クリックを受け取る。
// 戻り値の props を盤面の要素に渡し、その要素には touch-none と select-none を付ける
export function useGridPointer({
  rows,
  cols,
  targetRef,
  onTap,
  onSwipe,
  onLongPress,
  onSecondaryTap,
}: GridPointerOptions) {
  const startRef = useRef<{ x: number; y: number; cell: GridCell; threshold: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  function clearLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  useEffect(() => clearLongPress, []);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // 盤面の上に重ねたボタンの操作は対象外
    if (event.target instanceof Element && event.target.closest("button")) {
      return;
    }
    const rect = (targetRef?.current ?? event.currentTarget).getBoundingClientRect();
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * cols);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * rows);
    if (row < 0 || col < 0 || row >= rows || col >= cols) {
      return;
    }
    // 左ボタン（指・ペンも 0）以外は、右クリックだけ扱う
    if (event.button !== 0) {
      if (event.button === 2 && onSecondaryTap) {
        onSecondaryTap({ row, col });
      }
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = {
      x: event.clientX,
      y: event.clientY,
      cell: { row, col },
      threshold: (rect.width / cols) * SWIPE_THRESHOLD_RATIO,
    };
    startRef.current = start;
    clearLongPress();
    if (onLongPress) {
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        if (startRef.current === start) {
          startRef.current = null;
          onLongPress(start.cell);
        }
      }, LONG_PRESS_MS);
    }
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const start = startRef.current;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < start.threshold) {
      return;
    }
    // 指がずれたら長押しにはしない（離したときはタップとして扱う）
    clearLongPress();
    if (!onSwipe) {
      return;
    }
    startRef.current = null;
    if (Math.abs(dx) > Math.abs(dy)) {
      onSwipe(start.cell, dx > 0 ? "right" : "left");
    } else {
      onSwipe(start.cell, dy > 0 ? "down" : "up");
    }
  }

  function onPointerUp() {
    clearLongPress();
    const start = startRef.current;
    startRef.current = null;
    if (start) {
      onTap(start.cell);
    }
  }

  function onPointerCancel() {
    clearLongPress();
    startRef.current = null;
  }

  // 長押しや右クリックを使うときは、ブラウザのメニュー（右クリック・スマホの長押し）を出さない
  function onContextMenu(event: MouseEvent<HTMLElement>) {
    if (onLongPress || onSecondaryTap) {
      event.preventDefault();
    }
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onContextMenu };
}
