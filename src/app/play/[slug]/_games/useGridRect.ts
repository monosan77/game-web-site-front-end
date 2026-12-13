import { useRef, type PointerEvent, type RefObject } from "react";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";

// 押したマスと今のマスを角にした、四角い範囲（両端を含む）
export type GridRect = { top: number; left: number; bottom: number; right: number };

type GridRectOptions = {
  rows: number;
  cols: number;
  // マスの並んでいる要素。未指定ならハンドラーを渡した要素
  targetRef?: RefObject<HTMLElement | null>;
  // 押したマス。囲み始めるなら true を返す（false なら、離すまで何もしない）
  onStart?: (cell: GridCell) => boolean;
  // 囲んでいる範囲が変わった（押した瞬間にも1マスの範囲で呼ぶ）
  onChange: (rect: GridRect) => void;
  // 指を離した（canceled: 操作が中断された）
  onEnd: (rect: GridRect, canceled: boolean) => void;
};

export function rectOf(a: GridCell, b: GridCell): GridRect {
  return {
    top: Math.min(a.row, b.row),
    left: Math.min(a.col, b.col),
    bottom: Math.max(a.row, b.row),
    right: Math.max(a.col, b.col),
  };
}

// マス目を指・マウスでなぞって、四角く囲む操作（範囲を選んで消すパズルなど）。
// 盤面の外まで指を動かしたときは、端のマスまでの範囲にする。
// 戻り値の props を盤面の要素に渡し、その要素には touch-none と select-none を付ける
export function useGridRect({ rows, cols, targetRef, onStart, onChange, onEnd }: GridRectOptions) {
  const dragRef = useRef<{ anchor: GridCell; rect: GridRect } | null>(null);

  function cellAt(event: PointerEvent<HTMLElement>, clamp: boolean): GridCell | null {
    const rect = (targetRef?.current ?? event.currentTarget).getBoundingClientRect();
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * cols);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * rows);
    if (clamp) {
      return { row: Math.min(rows - 1, Math.max(0, row)), col: Math.min(cols - 1, Math.max(0, col)) };
    }
    if (row < 0 || col < 0 || row >= rows || col >= cols) {
      return null;
    }
    return { row, col };
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // 盤面の上に重ねたボタンの操作と、左ボタン（指・ペンも 0）以外は対象外
    if ((event.target instanceof Element && event.target.closest("button")) || event.button !== 0) {
      return;
    }
    const cell = cellAt(event, false);
    if (!cell || (onStart && !onStart(cell))) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = rectOf(cell, cell);
    dragRef.current = { anchor: cell, rect };
    onChange(rect);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    const rect = rectOf(drag.anchor, cellAt(event, true)!);
    const prev = drag.rect;
    if (rect.top === prev.top && rect.left === prev.left && rect.bottom === prev.bottom && rect.right === prev.right) {
      return;
    }
    drag.rect = rect;
    onChange(rect);
  }

  function end(canceled: boolean) {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    dragRef.current = null;
    onEnd(drag.rect, canceled);
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: () => end(false),
    onPointerCancel: () => end(true),
  };
}
