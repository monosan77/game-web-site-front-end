import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  addPopup,
  addRing,
  burst,
  createCanvasEffects,
  shake,
  updateCanvasEffects,
  type CanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import {
  BLOCK_HEIGHT,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
} from "@/app/play/[slug]/_games/towerStack/constants";
import { drawFrame, materialOf } from "@/app/play/[slug]/_games/towerStack/draw";
import {
  createInitialState,
  drop,
  floorY,
  start,
  step,
  type StackEvent,
  type StackPhase,
  type StackState,
} from "@/app/play/[slug]/_games/towerStack/logic";
import { playMiss, playPerfect, playPlace } from "@/app/play/[slug]/_games/towerStack/sounds";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.05;
// 落とすキー（KeyboardEvent.key）。一時停止は P / Esc
const DROP_KEYS = [" ", "Enter", "ArrowDown"];

// 段の真ん中の、画面の上からの位置
function screenY(state: StackState, floor: number): number {
  return FIELD_HEIGHT - (floorY(floor) - state.camera) - BLOCK_HEIGHT / 2;
}

// 置いたフロアの両端に、小さな土ぼこり
function dust(effects: CanvasEffects, state: StackState, floor: number, x: number, width: number) {
  const y = screenY(state, floor) + BLOCK_HEIGHT / 2;
  for (const edge of [x, x + width]) {
    burst(effects, edge, y, {
      color: "rgba(226, 232, 240, 0.9)",
      count: 5,
      speed: 60,
      size: 3,
      life: 0.4,
      gravity: -40,
    });
  }
}

function playEvents(effects: CanvasEffects, state: StackState, events: StackEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case "place":
        playPlace(event.floor);
        dust(effects, state, event.floor, event.x, event.width);
        break;
      case "perfect": {
        const x = event.x + event.width / 2;
        const y = screenY(state, event.floor);
        playPerfect(event.chain);
        dust(effects, state, event.floor, event.x, event.width);
        addRing(effects, x, y, { color: "#ffffff", radius: event.width * 0.6, width: 3, life: 0.45 });
        burst(effects, x, y, { color: materialOf(event.floor).roof, count: 10, speed: 140, size: 3 });
        addPopup(effects, x, y - 22, event.chain > 1 ? `PERFECT ×${event.chain}` : "PERFECT", {
          color: "#fde047",
          size: 15,
        });
        break;
      }
      case "miss":
        playMiss();
        shake(effects, 6, 0.35);
        break;
      case "over":
        break;
    }
  }
}

// Canvas の表示幅を測り、解像度を合わせる
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const widthRef = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(width * (FIELD_HEIGHT / FIELD_WIDTH) * ratio);
      widthRef.current = width;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);
  return widthRef;
}

export function useTowerStack(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<StackState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [phase, setPhase] = useState<StackPhase>("ready");
  const widthRef = useCanvasWidth(canvasRef);
  // 指で操作する端末か（始める前の案内の文を変える）
  const touchRef = useRef(typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // 押した: 始める前ならスタート、遊んでいる間は落とす
  const press = useCallback(() => {
    if (pausedRef.current) return;
    primeAudio();
    const state = stateRef.current!;
    if (state.phase === "ready") {
      start(state);
      setPhase(state.phase);
      return;
    }
    const events = drop(state);
    if (events.length === 0) return;
    playEvents(effectsRef.current!, state, events);
    callbacksRef.current.onScoreChange(state.score);
    if (events.some((event) => event.type === "over")) {
      setPhase(state.phase);
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!DROP_KEYS.includes(event.key) || event.repeat) return;
      // ボタン上の Enter / スペースは、そのボタンの操作にする
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      press();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [press]);

  // ゲームループ
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    // 雲・鳥などの背景の動きに使う時間（一時停止中は止める）
    let clock = 0;
    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current) {
        step(state, dt);
        clock += dt;
        updateCanvasEffects(effectsRef.current!, dt);
      }
      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / FIELD_WIDTH;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, state, effectsRef.current!, touchRef.current, clock);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef]);

  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      press();
    },
  };

  return { phase, pointerHandlers };
}
