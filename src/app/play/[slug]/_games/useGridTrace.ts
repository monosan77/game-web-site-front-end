import { useRef, type PointerEvent, type RefObject } from "react";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";

type GridTraceOptions = {
  rows: number;
  cols: number;
  // マスの並んでいる要素。未指定ならハンドラーを渡した要素
  targetRef?: RefObject<HTMLElement | null>;
  // 押したマス。なぞり始めるなら true を返す（false なら、離すまで何もしない）。
  // secondary は、マウスの右ボタンで押したか（allowSecondary のときだけ true になる）
  onStart: (cell: GridCell, secondary: boolean) => boolean;
  // なぞって入ったマス。指を速く動かしてマスを飛ばしたときも、上下左右に1マスずつ順に呼ぶ
  onEnter: (cell: GridCell) => void;
  // 指を離した・中断された
  onEnd?: () => void;
  // マウスの右ボタンでもなぞれるようにする（盤面の onContextMenu でブラウザのメニューを止める）
  allowSecondary?: boolean;
};

// マス目を指・マウスでなぞる操作（線をつなぐパズルなど）。
// 戻り値の props を盤面の要素に渡し、その要素には touch-none と select-none を付ける
export function useGridTrace({
  rows,
  cols,
  targetRef,
  onStart,
  onEnter,
  onEnd,
  allowSecondary = false,
}: GridTraceOptions) {
  // なぞっている最中の、最後に入ったマス
  const lastRef = useRef<GridCell | null>(null);

  function cellAt(event: PointerEvent<HTMLElement>): GridCell | null {
    const rect = (targetRef?.current ?? event.currentTarget).getBoundingClientRect();
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * cols);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * rows);
    if (row < 0 || col < 0 || row >= rows || col >= cols) {
      return null;
    }
    return { row, col };
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // 盤面の上に重ねたボタンの操作と、左ボタン（指・ペンも 0。allowSecondary なら右ボタンも）以外は対象外
    const secondary = allowSecondary && event.button === 2;
    if ((event.target instanceof Element && event.target.closest("button")) || (event.button !== 0 && !secondary)) {
      return;
    }
    const cell = cellAt(event);
    if (!cell || !onStart(cell, secondary)) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    lastRef.current = cell;
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const last = lastRef.current;
    const target = last && cellAt(event);
    if (!last || !target) {
      return;
    }
    // 離れたマスまで、残りの多い向きに1マスずつ進める
    let { row, col } = last;
    while (row !== target.row || col !== target.col) {
      const dr = target.row - row;
      const dc = target.col - col;
      if (Math.abs(dc) >= Math.abs(dr)) {
        col += Math.sign(dc);
      } else {
        row += Math.sign(dr);
      }
      onEnter({ row, col });
    }
    lastRef.current = target;
  }

  function end() {
    if (lastRef.current) {
      lastRef.current = null;
      onEnd?.();
    }
  }

  return { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end };
}
