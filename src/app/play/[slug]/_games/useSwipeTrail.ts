import { useCallback, useRef, type PointerEvent, type RefObject } from "react";

// なぞった線の点。x, y は基準の要素の論理座標（幅 width・高さ height）、time は秒（performance.now() / 1000）。
// stroke は押してから離すまでの1本ごとの番号（描くときに、別の線どうしをつながないため）
export type SwipePoint = { x: number; y: number; time: number; stroke: number };

type Options = {
  // 座標の基準にする要素（Canvas など）
  targetRef: RefObject<HTMLElement | null>;
  // 論理座標の幅と高さ（要素の表示の大きさから換算する）
  width: number;
  height: number;
  // 軌跡の点を残す秒数
  trailLife: number;
  // 押したとき。false を返すと、そのままなぞらない（始める前のタップなど）
  onStart?: (point: SwipePoint) => boolean | void;
  // 指が a から b へ動いた。speed は論理座標の単位 / 秒
  onSegment: (a: SwipePoint, b: SwipePoint, speed: number) => void;
};

// 指・マウスでなぞった線（スパッと斬りで追加）。押している間の動きを、短い線分ごとに onSegment に渡し、
// 描画用に最近の点を trailRef に残す。マウスはボタンを押している間だけなぞる
export function useSwipeTrail({ targetRef, width, height, trailLife, onStart, onSegment }: Options) {
  const trailRef = useRef<SwipePoint[]>([]);
  const activeRef = useRef<{ pointerId: number; last: SwipePoint } | null>(null);
  const strokeRef = useRef(0);

  const toPoint = useCallback(
    (clientX: number, clientY: number, timeStamp: number): SwipePoint | null => {
      const rect = targetRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * width,
        y: ((clientY - rect.top) / rect.height) * height,
        time: timeStamp / 1000,
        stroke: strokeRef.current,
      };
    },
    [targetRef, width, height],
  );

  // 古い点を捨てる（描画の前に呼んでもよい）
  const prune = useCallback(
    (now: number) => {
      const trail = trailRef.current;
      let i = 0;
      while (i < trail.length && now - trail[i].time > trailLife) i++;
      if (i > 0) trail.splice(0, i);
    },
    [trailLife],
  );

  const move = useCallback(
    (point: SwipePoint) => {
      const active = activeRef.current;
      if (!active) return;
      const a = active.last;
      const distance = Math.hypot(point.x - a.x, point.y - a.y);
      if (distance < 0.5) return;
      const dt = Math.max(point.time - a.time, 1 / 240);
      active.last = point;
      trailRef.current.push(point);
      onSegment(a, point, distance / dt);
    },
    [onSegment],
  );

  const end = useCallback(() => {
    activeRef.current = null;
  }, []);

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || activeRef.current) return;
      strokeRef.current += 1;
      const point = toPoint(event.clientX, event.clientY, event.timeStamp);
      if (!point) return;
      if (onStart?.(point) === false) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      activeRef.current = { pointerId: event.pointerId, last: point };
      prune(point.time);
      trailRef.current.push(point);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (activeRef.current?.pointerId !== event.pointerId) return;
      // 速く動かしたときの途中の点も使う（線分が長くなりすぎないように）
      const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
      const list = events.length > 0 ? events : [event.nativeEvent];
      for (const e of list) {
        const point = toPoint(e.clientX, e.clientY, e.timeStamp);
        if (point) move(point);
      }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (activeRef.current?.pointerId === event.pointerId) end();
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (activeRef.current?.pointerId === event.pointerId) end();
    },
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (activeRef.current?.pointerId === event.pointerId) end();
    },
  };

  return { trailRef, prune, cancel: end, handlers };
}
