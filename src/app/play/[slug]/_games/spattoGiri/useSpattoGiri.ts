import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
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
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  POINTS_PER_CUT,
  TRAIL_LIFE,
} from "@/app/play/[slug]/_games/spattoGiri/constants";
import { drawFrame, VEGGIES } from "@/app/play/[slug]/_games/spattoGiri/draw";
import {
  createInitialState,
  slice,
  start,
  step,
  type SliceEvent,
  type SlicePhase,
  type SliceState,
} from "@/app/play/[slug]/_games/spattoGiri/logic";
import { playBomb, playCombo, playCut, playDrop, playOver } from "@/app/play/[slug]/_games/spattoGiri/sounds";
import { useSwipeTrail, type SwipePoint } from "@/app/play/[slug]/_games/useSwipeTrail";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.05;

function playEvents(effects: CanvasEffects, state: SliceState, events: SliceEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case "cut": {
        const v = VEGGIES[event.kind];
        playCut(state.combo.count);
        burst(effects, event.x, event.y, { color: v.inside, count: 10, speed: 150, size: 4, life: 0.5, gravity: 400 });
        burst(effects, event.x, event.y, { color: v.skin, count: 5, speed: 110, size: 3, life: 0.4, gravity: 400 });
        addPopup(effects, event.x, event.y - 10, `+${POINTS_PER_CUT}`, { color: "#ffffff", size: 13, life: 0.6 });
        break;
      }
      case "combo":
        playCombo(event.count);
        addPopup(effects, event.x, event.y - 34, `${event.count}連斬り +${event.bonus}`, {
          color: "#fde047",
          size: 17,
          life: 1.1,
        });
        addRing(effects, event.x, event.y, { color: "#fde047", radius: 46, width: 3, life: 0.45 });
        break;
      case "drop":
        playDrop();
        addPopup(effects, event.x, FIELD_HEIGHT - 30, "×", { color: "#ef4444", size: 26, life: 0.9 });
        shake(effects, 3, 0.2);
        break;
      case "bomb":
        playBomb();
        burst(effects, event.x, event.y, { color: "#fde047", count: 24, speed: 260, size: 5, life: 0.7 });
        burst(effects, event.x, event.y, { color: "#f97316", count: 16, speed: 180, size: 6, life: 0.6 });
        addRing(effects, event.x, event.y, { color: "#ffffff", radius: 90, width: 5, life: 0.5 });
        shake(effects, 9, 0.45);
        break;
      case "over":
        playOver();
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

export function useSpattoGiri(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<SliceState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [phase, setPhase] = useState<SlicePhase>("ready");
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

  // 起きたことの演出・音と、点・終わりの通知
  const handleEvents = useCallback((events: SliceEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, state, events);
    if (events.some((event) => event.type === "cut" || event.type === "combo")) {
      callbacksRef.current.onScoreChange(state.score);
    }
    if (events.some((event) => event.type === "over")) {
      setPhase(state.phase);
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  const onStart = useCallback(() => {
    primeAudio();
    if (pausedRef.current) return false;
    const state = stateRef.current!;
    if (state.phase === "ready") {
      start(state);
      setPhase(state.phase);
      return false;
    }
    return state.phase === "playing";
  }, []);

  const onSegment = useCallback(
    (a: SwipePoint, b: SwipePoint, speed: number) => {
      if (pausedRef.current) return;
      handleEvents(slice(stateRef.current!, a.x, a.y, b.x, b.y, speed));
    },
    [handleEvents],
  );

  const { trailRef, prune, cancel, handlers } = useSwipeTrail({
    targetRef: canvasRef,
    width: FIELD_WIDTH,
    height: FIELD_HEIGHT,
    trailLife: TRAIL_LIFE,
    onStart,
    onSegment,
  });

  // 一時停止したら、なぞっている途中の線を終わらせる
  useEffect(() => {
    if (paused) cancel();
  }, [paused, cancel]);

  // ゲームループ
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    // 爆弾の火花などに使う時間（一時停止中は止める）
    let clock = 0;
    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current) {
        handleEvents(step(state, dt));
        clock += dt;
        updateCanvasEffects(effectsRef.current!, dt);
      }
      prune(now / 1000);
      if (widthRef.current > 0) {
        const ratio = canvas!.width / FIELD_WIDTH;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, state, effectsRef.current!, trailRef.current, now / 1000, clock, touchRef.current);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents, prune, trailRef]);

  return { phase, handlers };
}
