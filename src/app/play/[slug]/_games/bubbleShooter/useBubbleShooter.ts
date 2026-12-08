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
  BUBBLE_COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  KEY_TURN_SPEED,
  NEXT_X,
  NEXT_Y,
  SHOOTER_Y,
  STEP,
  SWAP_HIT_RADIUS,
} from "@/app/play/[slug]/_games/bubbleShooter/constants";
import { createVisuals, drawFrame, type BubbleVisuals } from "@/app/play/[slug]/_games/bubbleShooter/draw";
import {
  angleToward,
  clampAngle,
  createInitialState,
  shoot,
  step,
  swap,
  type BubbleEvent,
  type BubblePhase,
  type BubbleState,
} from "@/app/play/[slug]/_games/bubbleShooter/logic";
import {
  playBounce,
  playCeiling,
  playClear,
  playDrop,
  playGameOver,
  playPop,
  playShoot,
  playStick,
} from "@/app/play/[slug]/_games/bubbleShooter/sounds";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.1;
// 落ちる玉の重力（px/s²）と、天井が下がるのを追いかける速さ（段/秒）
const FALL_GRAVITY = 1800;
const CEILING_SPEED = 4;
// 消える玉の演出の長さ（秒）
const POP_DURATION = 0.18;

const LEFT_KEYS = new Set(["ArrowLeft", "a", "A"]);
const RIGHT_KEYS = new Set(["ArrowRight", "d", "D"]);
const SHOOT_KEYS = new Set([" ", "ArrowUp", "Enter", "w", "W"]);
const SWAP_KEYS = new Set(["ArrowDown", "s", "S", "x", "X", "c", "C"]);

function playEvents(effects: CanvasEffects, visuals: BubbleVisuals, events: BubbleEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case "shoot":
        playShoot();
        break;
      case "bounce":
        playBounce();
        break;
      case "stick":
        if (!events.some((e) => e.type === "pop")) playStick();
        break;
      case "pop": {
        for (const bubble of event.bubbles) {
          visuals.popping.push({ ...bubble, age: 0 });
          burst(effects, bubble.x, bubble.y, {
            color: BUBBLE_COLORS[bubble.color].edge,
            count: 6,
            speed: 140,
            size: 4,
          });
        }
        const center = event.bubbles[Math.floor(event.bubbles.length / 2)];
        addPopup(effects, center.x, center.y, `+${event.points}`, { color: "#ffffff", size: 14 });
        playPop(event.bubbles.length);
        break;
      }
      case "drop": {
        for (const bubble of event.bubbles) {
          visuals.falling.push({
            ...bubble,
            vx: (Math.random() - 0.5) * 160,
            vy: -60 - Math.random() * 140,
            spin: 0,
          });
        }
        const top = event.bubbles.reduce((a, b) => (b.y < a.y ? b : a));
        addPopup(effects, top.x, top.y, `+${event.points}`, {
          color: "#fde047",
          size: Math.min(30, 16 + event.bubbles.length),
          life: 1.1,
        });
        if (event.bubbles.length >= 6) shake(effects, Math.min(8, event.bubbles.length / 2), 0.3);
        playDrop(event.bubbles.length);
        break;
      }
      case "ceiling":
        shake(effects, 6, 0.35);
        playCeiling();
        break;
      case "clear":
        addRing(effects, event.x, event.y, { color: "#fde047", radius: 180, width: 6, life: 0.7 });
        addPopup(effects, event.x, event.y + 60, `CLEAR BONUS +${event.bonus}`, {
          color: "#fde047",
          size: 18,
          life: 1.5,
        });
        playClear();
        break;
      case "over":
        shake(effects, 6, 0.4);
        playGameOver();
        break;
      case "stage":
        break;
    }
  }
}

// 見た目だけの動きを進める
function updateVisuals(visuals: BubbleVisuals, state: BubbleState, dt: number) {
  if (visuals.ceiling < state.ceiling) {
    visuals.ceiling = Math.min(state.ceiling, visuals.ceiling + CEILING_SPEED * dt);
  } else {
    visuals.ceiling = state.ceiling;
  }
  for (const bubble of visuals.falling) {
    bubble.vy += FALL_GRAVITY * dt;
    bubble.x += bubble.vx * dt;
    bubble.y += bubble.vy * dt;
    bubble.spin += bubble.vx * 0.01 * dt;
  }
  visuals.falling = visuals.falling.filter((bubble) => bubble.y < FIELD_HEIGHT + 40);
  for (const bubble of visuals.popping) bubble.age += dt / POP_DURATION;
  visuals.popping = visuals.popping.filter((bubble) => bubble.age < 1);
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

export function useBubbleShooter(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<BubbleState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const visualsRef = useRef<BubbleVisuals | null>(null);
  if (visualsRef.current === null) visualsRef.current = createVisuals();
  const [phase, setPhase] = useState<BubblePhase>("aiming");
  const widthRef = useCanvasWidth(canvasRef);
  // 押している指（マウス）。null は押していない。swap は次の玉の上で押したとき
  const pressRef = useRef<{ pointerId: number; swap: boolean } | null>(null);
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

  const handleEvents = useCallback((events: BubbleEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, visualsRef.current!, events);
    if (events.some((event) => event.type === "pop" || event.type === "drop" || event.type === "clear")) {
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

  const shootNow = useCallback(() => {
    if (pausedRef.current) return;
    handleEvents(shoot(stateRef.current!));
  }, [handleEvents]);

  const swapNow = useCallback(() => {
    if (pausedRef.current) return;
    if (swap(stateRef.current!)) playShoot();
  }, []);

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
        const held = heldKeysRef.current;
        const direction =
          ([...held].some((key) => LEFT_KEYS.has(key)) ? 1 : 0) -
          ([...held].some((key) => RIGHT_KEYS.has(key)) ? 1 : 0);
        if (direction !== 0) state.angle = clampAngle(state.angle + direction * KEY_TURN_SPEED * dt);
        accumulator += dt;
        const events: BubbleEvent[] = [];
        while (accumulator >= STEP) {
          accumulator -= STEP;
          events.push(...step(state));
        }
        handleEvents(events);
        updateVisuals(visualsRef.current!, state, dt);
        updateCanvasEffects(effectsRef.current!, dt);
      }
      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, state, visualsRef.current!, effectsRef.current!, now / 1000);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents]);

  // キーボード: ← → で向きを変え、スペース / ↑ で撃つ、↓ / X で入れ替える
  useEffect(() => {
    const held = heldKeysRef.current;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (LEFT_KEYS.has(event.key) || RIGHT_KEYS.has(event.key)) {
        event.preventDefault();
        held.add(event.key);
        primeAudio();
      } else if (SHOOT_KEYS.has(event.key)) {
        event.preventDefault();
        if (event.repeat) return;
        primeAudio();
        shootNow();
      } else if (SWAP_KEYS.has(event.key)) {
        event.preventDefault();
        if (event.repeat) return;
        primeAudio();
        swapNow();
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
  }, [shootNow, swapNow]);

  // 画面の座標を論理座標にする
  const toField = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return null;
      const scale = FIELD_WIDTH / rect.width;
      return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
    },
    [canvasRef],
  );

  const aimAt = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const point = toField(event);
      if (!point || pausedRef.current) return;
      stateRef.current!.angle = angleToward(point.x, point.y);
    },
    [toField],
  );

  // 指: なぞって狙い、離すと撃つ（発射台より下で離すとやめる）。マウス: 動かして狙い、クリックで撃つ。
  // どちらも、次の玉を押すと入れ替える
  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.target instanceof Element && event.target.closest("button")) return;
      if (pressRef.current) return;
      primeAudio();
      const point = toField(event);
      const onNext = point !== null && Math.hypot(point.x - NEXT_X, point.y - NEXT_Y) <= SWAP_HIT_RADIUS;
      event.currentTarget.setPointerCapture(event.pointerId);
      pressRef.current = { pointerId: event.pointerId, swap: onNext };
      if (!onNext) aimAt(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current;
      if (press?.swap) return;
      if (event.pointerType !== "mouse" && press?.pointerId !== event.pointerId) return;
      aimAt(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      pressRef.current = null;
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      if (press.swap) {
        swapNow();
        return;
      }
      const point = toField(event);
      if (!point || point.y > SHOOTER_Y) return;
      aimAt(event);
      shootNow();
    },
    onPointerCancel() {
      pressRef.current = null;
    },
  };

  return { phase, pointerHandlers };
}
