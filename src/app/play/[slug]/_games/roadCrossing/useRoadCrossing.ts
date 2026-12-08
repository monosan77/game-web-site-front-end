import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useKeyboardDirection } from "@/app/play/[slug]/_games/useDirectionControls";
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
  CELL,
  COIN_POINTS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  STEP,
} from "@/app/play/[slug]/_games/roadCrossing/constants";
import { colCenter, drawFrame, rowTop } from "@/app/play/[slug]/_games/roadCrossing/draw";
import {
  createInitialState,
  input,
  step,
  type CrossingEvent,
  type CrossingPhase,
  type CrossingState,
} from "@/app/play/[slug]/_games/roadCrossing/logic";
import { playBell, playBlocked, playCoin, playDie, playHop } from "@/app/play/[slug]/_games/roadCrossing/sounds";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.1;
// スワイプとみなす最小の移動距離（px）。これより動かさずに離したらタップ（前へ）
const SWIPE_THRESHOLD = 24;

function playEvents(effects: CanvasEffects, state: CrossingState, events: CrossingEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case "hop":
        playHop();
        break;
      case "blocked":
        playBlocked();
        break;
      case "coin": {
        const x = colCenter(event.x);
        const y = rowTop(event.row, state.camera) + CELL / 2;
        burst(effects, x, y, { color: COLORS.coin, count: 10, speed: 120, size: 3 });
        addPopup(effects, x, y - 8, `+${COIN_POINTS}`, { color: COLORS.coin, size: 14 });
        playCoin();
        break;
      }
      case "bell":
        playBell();
        break;
      case "die": {
        const x = colCenter(event.x);
        const y = rowTop(event.row, state.camera) + CELL / 2;
        if (event.cause === "water" || event.cause === "swept") {
          addRing(effects, x, y, { color: "#ffffff", radius: CELL * 0.8, width: 3, life: 0.6 });
          burst(effects, x, y, { color: "#bfdbfe", count: 14, speed: 120, size: 4, gravity: 300 });
        } else {
          burst(effects, x, y, { color: COLORS.fur, count: 16, speed: 200, size: 4 });
          shake(effects, event.cause === "train" ? 9 : 6, 0.35);
        }
        playDie(event.cause);
        break;
      }
      case "advance":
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

export function useRoadCrossing(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<CrossingState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [phase, setPhase] = useState<CrossingPhase>("ready");
  const widthRef = useCanvasWidth(canvasRef);
  // 押し始めた位置。null は押していない
  const pressRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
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

  const handleEvents = useCallback((events: CrossingEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, state, events);
    if (events.some((event) => event.type === "advance" || event.type === "coin")) {
      callbacksRef.current.onScoreChange(state.score);
    }
    setPhase(state.phase);
    if (events.some((event) => event.type === "over")) {
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  const move = useCallback(
    (direction: Direction) => {
      if (pausedRef.current) return;
      primeAudio();
      handleEvents(input(stateRef.current!, direction));
    },
    [handleEvents],
  );
  useKeyboardDirection(move);

  // ゲームループ。ルールは決まった幅の時間で進め、どの端末でも同じ動きにする
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current) {
        accumulator += dt;
        const events: CrossingEvent[] = [];
        while (accumulator >= STEP) {
          accumulator -= STEP;
          events.push(...step(state));
        }
        handleEvents(events);
        updateCanvasEffects(effectsRef.current!, dt);
      }
      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, state, effectsRef.current!, touchRef.current);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents]);

  // 指・マウス: 動かさずに離したら前へ。押したまま動かしたら、その向きへ（1回押すごとに1歩）
  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.target instanceof Element && event.target.closest("button")) return;
      if (pressRef.current) return;
      primeAudio();
      event.currentTarget.setPointerCapture(event.pointerId);
      pressRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      const dx = event.clientX - press.x;
      const dy = event.clientY - press.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;
      pressRef.current = null;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
      else move(dy > 0 ? "down" : "up");
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      pressRef.current = null;
      move("up");
    },
    onPointerCancel() {
      pressRef.current = null;
    },
  };

  return { phase, pointerHandlers };
}
