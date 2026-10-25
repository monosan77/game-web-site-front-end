import { useRef, type PointerEvent, type RefObject } from "react";

// タップ（クリック）とみなす、押してから離すまでの移動距離の上限（px）
const TAP_THRESHOLD = 10;

type PointerControlsOptions = {
  // 位置の基準にする要素（盤面の Canvas など）。未指定ならハンドラーを渡した要素
  targetRef?: RefObject<HTMLElement | null>;
  // ポインターの位置。基準の要素の左上を (0, 0)、右下を (1, 1) とした割合で渡す
  onMove: (x: number, y: number) => void;
  // 動かさずに押して離したとき（タップ・クリック）
  onTap?: () => void;
};

// 指・マウスの位置での操作（ブロック崩しのパドルなど）。戻り値の props を盤面の要素に渡し、その要素には touch-none を付ける。
// マウスは押さずに動かすだけでも位置を受け取る（指は触れている間だけ）
export function usePointerControls({ targetRef, onMove, onTap }: PointerControlsOptions) {
  const startRef = useRef<{ x: number; y: number } | null>(null);

  function emitMove(event: PointerEvent<HTMLElement>) {
    const target = targetRef?.current ?? event.currentTarget;
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    onMove((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // 盤面の上に重ねたボタンの操作は対象外（ポインターを捕捉するとボタンのクリックが発生しなくなるため）
    if (event.target instanceof Element && event.target.closest("button")) {
      return;
    }
    // 要素の外に指が出ても位置を受け取り続ける
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY };
    emitMove(event);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    // 指は触れている間だけ追従する（マウスは押していなくても追従する）
    if (event.pointerType !== "mouse" && !startRef.current) {
      return;
    }
    emitMove(event);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const start = startRef.current;
    startRef.current = null;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < TAP_THRESHOLD) {
      onTap?.();
    }
  }

  function onPointerCancel() {
    startRef.current = null;
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
