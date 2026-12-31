import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import type { useBattle } from "@/app/play/[slug]/_games/outpost/useBattle";

type Controls = Pick<ReturnType<typeof useBattle>, "press" | "hover" | "viewOf">;

// これより動いたら、押したのではなくマップを動かしたとみなす（px）
const DRAG_START = 8;
// 指を止めてから離したときは、すべらせない（ミリ秒）
const STILL = 70;

// マップの操作。1本指（マウス）で動かし、2本指でつまんで拡大・縮小、ホイールで拡大・縮小。動かさずに離したら、押したとみなす
export function useMapGestures(boardRef: RefObject<HTMLElement | null>, { press, hover, viewOf }: Controls) {
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const motion = useRef({ x: 0, y: 0, moved: false, vx: 0, vy: 0, at: 0 });

  // ホイールは、ページが動かないように止める必要があるので、自分で登録する
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const handle = (event: WheelEvent) => {
      event.preventDefault();
      const rect = board.getBoundingClientRect();
      const amount = event.deltaMode === 1 ? event.deltaY * 30 : event.deltaY;
      // つまむ操作（トラックパッド）は ctrlKey が付いて届き、値が小さい
      viewOf()?.zoomAt(Math.exp(-amount * (event.ctrlKey ? 0.01 : 0.0015)), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    board.addEventListener("wheel", handle, { passive: false });
    return () => board.removeEventListener("wheel", handle);
  }, [boardRef, viewOf]);

  const at = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = at(event);
      if (fingers.current.size === 0) motion.current = { ...point, moved: false, vx: 0, vy: 0, at: event.timeStamp };
      else motion.current.moved = true;
      fingers.current.set(event.pointerId, point);
      viewOf()?.stop();
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const point = at(event);
      const last = fingers.current.get(event.pointerId);
      if (!last) {
        if (event.pointerType === "mouse") hover(point.x, point.y);
        return;
      }
      const view = viewOf();
      const state = motion.current;
      if (fingers.current.size > 1) {
        const [other] = [...fingers.current].filter(([id]) => id !== event.pointerId).map(([, finger]) => finger);
        const before = Math.hypot(last.x - other.x, last.y - other.y);
        const after = Math.hypot(point.x - other.x, point.y - other.y);
        view?.panBy((point.x - last.x) / 2, (point.y - last.y) / 2);
        if (before > 10 && after > 10) {
          view?.zoomAt(after / before, { x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 });
        }
      } else {
        if (!state.moved && Math.hypot(point.x - state.x, point.y - state.y) < DRAG_START) return;
        state.moved = true;
        const [dx, dy] = [point.x - last.x, point.y - last.y];
        view?.panBy(dx, dy);
        const seconds = Math.max(0.004, (event.timeStamp - state.at) / 1000);
        state.vx = state.vx * 0.5 + (dx / seconds) * 0.5;
        state.vy = state.vy * 0.5 + (dy / seconds) * 0.5;
        state.at = event.timeStamp;
      }
      fingers.current.set(event.pointerId, point);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (!fingers.current.delete(event.pointerId) || fingers.current.size > 0) {
        // 2本指から1本になったら、残った指の速さは0から測りなおす
        motion.current = { ...motion.current, vx: 0, vy: 0, at: event.timeStamp };
        return;
      }
      const { moved, vx, vy, at: movedAt } = motion.current;
      const point = at(event);
      if (!moved) press(point.x, point.y, event.pointerType === "mouse");
      else if (event.timeStamp - movedAt < STILL) viewOf()?.glide(vx, vy);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      fingers.current.delete(event.pointerId);
    },
  };
}
