import { useEffect, useRef, useState, type PointerEvent } from "react";

// 持っている物を表示する位置（画面の座標）。指で操作しているときは、指より上にずらした位置
export type DragPoint = { x: number; y: number };

export type DragState<T> = {
  item: T;
  point: DragPoint;
};

type DragDropOptions<T> = {
  // 指・ペンで操作するとき、持っている物を指からどれだけ上に表示するか（px）。指で隠れないようにする
  touchLift?: number;
  // 持ち上げた瞬間
  onStart?: (item: T) => void;
  // 持っている間、動かすたびに呼ぶ（持ち上げた瞬間にも呼ぶ）
  onMove?: (item: T, point: DragPoint) => void;
  // 離した位置。置けるかどうかはゲーム側で判断する
  onDrop: (item: T, point: DragPoint) => void;
  // 指が外れたなど、操作が中断されたとき
  onCancel?: (item: T) => void;
  disabled?: boolean;
};

// 物を持って運んで置く操作（ピースを盤面に置くなど）。
// dragHandlers(item) の戻り値を持ち上げる要素に渡し、その要素には touch-none と select-none を付ける。
// 運んでいる間はその要素を消さない（指の操作がその要素に結び付いているため。見えなくするだけにする）
export function useDragDrop<T>({
  touchLift = 0,
  onStart,
  onMove,
  onDrop,
  onCancel,
  disabled = false,
}: DragDropOptions<T>) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const callbacksRef = useRef({ onStart, onMove, onDrop, onCancel });
  // 運んでいる最中なら、画面のリスナーを外す関数
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    callbacksRef.current = { onStart, onMove, onDrop, onCancel };
  });

  useEffect(() => () => stopRef.current?.(), []);

  function start(item: T, event: PointerEvent<HTMLElement>) {
    if (disabled || event.button !== 0 || stopRef.current) {
      return;
    }
    event.preventDefault();
    const { pointerId } = event;
    const lift = event.pointerType === "mouse" ? 0 : touchLift;
    const toPoint = (e: { clientX: number; clientY: number }): DragPoint => ({ x: e.clientX, y: e.clientY - lift });

    function update(point: DragPoint) {
      setDrag({ item, point });
      callbacksRef.current.onMove?.(item, point);
    }

    function handleMove(e: globalThis.PointerEvent) {
      if (e.pointerId === pointerId) {
        update(toPoint(e));
      }
    }

    function handleUp(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) {
        return;
      }
      stop();
      setDrag(null);
      callbacksRef.current.onDrop(item, toPoint(e));
    }

    function handleCancel(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) {
        return;
      }
      stop();
      setDrag(null);
      callbacksRef.current.onCancel?.(item);
    }

    function stop() {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
      stopRef.current = null;
    }

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    stopRef.current = stop;
    callbacksRef.current.onStart?.(item);
    update(toPoint(event));
  }

  function dragHandlers(item: T) {
    return { onPointerDown: (event: PointerEvent<HTMLElement>) => start(item, event) };
  }

  return { drag, dragHandlers };
}
