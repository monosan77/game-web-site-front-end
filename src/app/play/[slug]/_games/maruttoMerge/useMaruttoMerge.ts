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
import { accumulateSteps } from "@/app/play/[slug]/_games/circlePhysics";
import {
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  KEY_SPEED,
} from "@/app/play/[slug]/_games/maruttoMerge/constants";
import { drawFrame } from "@/app/play/[slug]/_games/maruttoMerge/draw";
import {
  clampDropX,
  createInitialState,
  drop,
  radiusOf,
  step,
  type MergeEvent,
  type MergePhase,
  type MergeState,
} from "@/app/play/[slug]/_games/maruttoMerge/logic";
import { playDrop, playGameOver, playMerge, playVanish } from "@/app/play/[slug]/_games/maruttoMerge/sounds";

export type MergeHud = { phase: MergePhase; bestLevel: number };

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.1;
const LEFT_KEYS = new Set(["ArrowLeft", "a", "A"]);
const RIGHT_KEYS = new Set(["ArrowRight", "d", "D"]);
const DROP_KEYS = new Set([" ", "ArrowDown", "Enter", "s", "S"]);

function playEvents(effects: CanvasEffects, events: MergeEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case "drop":
        playDrop();
        break;
      case "merge": {
        const color = COLORS[event.level - 1].edge;
        burst(effects, event.x, event.y, { color, count: 8 + event.level * 2, speed: 90 + event.level * 15, size: 3 });
        addRing(effects, event.x, event.y, { color, radius: radiusOf(event.level) * 1.4, width: 3 });
        addPopup(effects, event.x, event.y - radiusOf(event.level) * 0.4, `+${event.points}`, {
          color: color,
          size: 12 + event.level,
        });
        if (event.level >= 8) shake(effects, event.level - 5, 0.3);
        playMerge(event.level);
        break;
      }
      case "vanish":
        burst(effects, event.x, event.y, { color: "#f59e0b", count: 48, speed: 320, size: 5, life: 0.9 });
        addRing(effects, event.x, event.y, { color: "#f59e0b", radius: 160, width: 5, life: 0.6 });
        addPopup(effects, event.x, event.y, `+${event.points}`, { color: "#d97706", size: 26, life: 1.2 });
        shake(effects, 8, 0.5);
        playVanish();
        break;
      case "over":
        shake(effects, 5, 0.4);
        playGameOver();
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

export function useMaruttoMerge(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<MergeState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [hud, setHud] = useState<MergeHud>({ phase: "playing", bestLevel: 0 });
  const widthRef = useCanvasWidth(canvasRef);
  const pressingRef = useRef(false);
  const heldKeysRef = useRef(new Set<string>());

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

  const handleEvents = useCallback((events: MergeEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, events);
    if (events.some((event) => event.type === "merge" || event.type === "vanish")) {
      callbacksRef.current.onScoreChange(state.score);
    }
    setHud((hud) =>
      hud.phase === state.phase && hud.bestLevel === state.bestLevel
        ? hud
        : { phase: state.phase, bestLevel: state.bestLevel },
    );
    if (events.some((event) => event.type === "over")) {
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  const dropHeld = useCallback(() => {
    if (pausedRef.current) return;
    const result = drop(stateRef.current!);
    handleEvents(result.events);
  }, [handleEvents]);

  // ゲームループ。物理は決まった幅の時間で進め、どの端末でも同じ動きにする
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    const accumulator = { time: 0 };

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current) {
        const held = heldKeysRef.current;
        const direction =
          ([...held].some((key) => RIGHT_KEYS.has(key)) ? 1 : 0) -
          ([...held].some((key) => LEFT_KEYS.has(key)) ? 1 : 0);
        if (direction !== 0) {
          state.dropX = clampDropX(state.dropX + direction * KEY_SPEED * dt, state.held);
        }
        const events: MergeEvent[] = [];
        const steps = accumulateSteps(accumulator, dt);
        for (let i = 0; i < steps; i++) events.push(...step(state));
        handleEvents(events);
        updateCanvasEffects(effectsRef.current!, dt);
      } else {
        accumulator.time = 0;
      }
      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, state, effectsRef.current!, now / 1000);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents]);

  // キーボード: ← → で動かし、スペース / ↓ / Enter で落とす
  useEffect(() => {
    const held = heldKeysRef.current;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (LEFT_KEYS.has(event.key) || RIGHT_KEYS.has(event.key)) {
        event.preventDefault();
        held.add(event.key);
        primeAudio();
      } else if (DROP_KEYS.has(event.key)) {
        event.preventDefault();
        if (event.repeat) return;
        primeAudio();
        dropHeld();
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      held.delete(event.key);
    }
    function onBlur() {
      held.clear();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [dropHeld]);

  const moveTo = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const canvas = canvasRef.current;
      if (!canvas || pausedRef.current) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const state = stateRef.current!;
      state.dropX = clampDropX(((event.clientX - rect.left) / rect.width) * FIELD_WIDTH, state.held);
    },
    [canvasRef],
  );

  // 指: なぞって位置を決め、離すと落とす。マウス: 動かして位置を決め、クリックで落とす
  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.target instanceof Element && event.target.closest("button")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      pressingRef.current = true;
      primeAudio();
      moveTo(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== "mouse" && !pressingRef.current) return;
      moveTo(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (!pressingRef.current) return;
      pressingRef.current = false;
      moveTo(event);
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      dropHeld();
    },
    onPointerCancel() {
      pressingRef.current = false;
    },
  };

  return { hud, pointerHandlers };
}
