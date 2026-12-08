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
  BALLS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  STEP,
} from "@/app/play/[slug]/_games/pinball/constants";
import { drawFrame, ITEM_LABELS } from "@/app/play/[slug]/_games/pinball/draw";
import {
  createInitialState,
  releaseCharge,
  scoreMultiplier,
  setFlipper,
  startCharge,
  step,
  type BallPhase,
  type PinballEvent,
  type PinballState,
  type Side,
} from "@/app/play/[slug]/_games/pinball/logic";
import {
  playBumper,
  playDrain,
  playEject,
  playFlip,
  playHole,
  playItemGet,
  playItemHit,
  playItemSpawn,
  playJackpot,
  playLane,
  playLaunch,
  playMultiball,
  playMultiplier,
  playSave,
  playSling,
  playSpinner,
  playTarget,
} from "@/app/play/[slug]/_games/pinball/sounds";

export type PinballHud = { phase: BallPhase; balls: number; multiplier: number };

const MAX_FRAME_DELTA = 0.1;
const LEFT_KEYS = new Set(["ArrowLeft", "z", "Z"]);
const RIGHT_KEYS = new Set(["ArrowRight", "/", "?"]);
const LAUNCH_KEYS = new Set([" ", "ArrowDown"]);

// アイテムを取ったときに出す文字
function itemMessage(event: Extract<PinballEvent, { type: "item" }>) {
  switch (event.kind) {
    case "bonus":
      return `ボーナス +${event.points}`;
    case "save":
      return "ボールセーブ！";
    case "double":
      return "得点2倍！";
    case "multi":
      return "マルチボール！";
  }
}

function playEvents(effects: CanvasEffects, events: PinballEvent[]) {
  // スピナーは1フレームに何回も回ることがあるので、音は1回だけ鳴らす
  if (events.some((event) => event.type === "spinner")) playSpinner();
  for (const event of events) {
    switch (event.type) {
      case "flip":
        playFlip();
        break;
      case "bumper":
        burst(effects, event.x, event.y, { color: COLORS.bumper, count: 10, speed: 160, size: 2.5 });
        addRing(effects, event.x, event.y, { color: COLORS.bumper, radius: 34, width: 3, life: 0.3 });
        addPopup(effects, event.x, event.y - 22, `+${event.points}`, { color: COLORS.bumperLit, size: 12 });
        playBumper(event.index);
        break;
      case "sling":
        burst(effects, event.x, event.y, { color: COLORS.sling, count: 6, speed: 120, size: 2 });
        playSling();
        break;
      case "target":
        burst(effects, event.x + 6, event.y, { color: COLORS.target, count: 10, speed: 140, size: 2.5 });
        addPopup(effects, event.x + 30, event.y, `+${event.points}`, { color: COLORS.target, size: 12 });
        playTarget(false);
        break;
      case "allTargets":
        addPopup(effects, 60, 150, `+${event.points}`, { color: COLORS.target, size: 18, life: 1.1 });
        playTarget(true);
        break;
      case "lane":
        playLane();
        break;
      case "multiplier":
        addPopup(effects, 135, 110, `倍率 ×${event.multiplier}`, { color: COLORS.laneLit, size: 20, life: 1.3 });
        shake(effects, 3, 0.25);
        playMultiplier();
        break;
      case "launch":
        playLaunch(event.power);
        break;
      case "hole":
        addRing(effects, event.x, event.y, { color: COLORS.hole, radius: 30, width: 3, life: 0.4 });
        addPopup(effects, event.x - 20, event.y - 24, `+${event.points}`, { color: COLORS.hole, size: 12 });
        playHole();
        break;
      case "jackpot":
        burst(effects, event.x, event.y, { color: COLORS.hole, count: 24, speed: 220, size: 3 });
        addPopup(effects, 135, 150, `JACKPOT +${event.points}`, { color: COLORS.hole, size: 18, life: 1.3 });
        shake(effects, 4, 0.3);
        playJackpot();
        break;
      case "eject":
        playEject();
        break;
      case "multiball":
        addPopup(effects, 135, 130, "マルチボール！", { color: COLORS.items.multi, size: 22, life: 1.5 });
        shake(effects, 4, 0.35);
        playMultiball();
        break;
      case "multiballEnd":
      case "doubleEnd":
      case "spinner":
        break;
      case "itemSpawn":
        addRing(effects, event.x, event.y, { color: COLORS.items[event.kind], radius: 26, width: 2, life: 0.5 });
        playItemSpawn();
        break;
      case "itemHit":
        burst(effects, event.x, event.y, { color: COLORS.items[event.kind], count: 8, speed: 130, size: 2.5 });
        addPopup(effects, event.x, event.y - 18, `あと${event.hitsLeft}`, {
          color: COLORS.items[event.kind],
          size: 11,
        });
        shake(effects, 2, 0.12);
        playItemHit();
        break;
      case "item":
        burst(effects, event.x, event.y, { color: COLORS.items[event.kind], count: 20, speed: 200, size: 3 });
        addRing(effects, event.x, event.y, { color: COLORS.items[event.kind], radius: 36, width: 3, life: 0.4 });
        // マルチボールは、そちらのイベントで大きく出す
        if (event.kind !== "multi") {
          addPopup(effects, event.x, event.y - 22, itemMessage(event), {
            color: COLORS.items[event.kind],
            size: 14,
            life: 1.2,
          });
        }
        playItemGet();
        break;
      case "itemExpire":
        burst(effects, event.x, event.y, { color: "rgba(148, 163, 184, 0.8)", count: 6, speed: 60, size: 2 });
        addPopup(effects, event.x, event.y - 16, `${ITEM_LABELS[event.kind].name} 消えた`, {
          color: "rgba(148, 163, 184, 0.9)",
          size: 9,
        });
        break;
      case "save":
        addPopup(effects, 135, 380, "BALL SAVE!", { color: COLORS.save, size: 16, life: 1.2 });
        playSave();
        break;
      case "drain":
        shake(effects, 4, 0.3);
        playDrain();
        break;
      case "wall":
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

const hudOf = (state: PinballState): PinballHud => ({
  phase: state.phase,
  balls: state.ballsLeft,
  multiplier: scoreMultiplier(state),
});

export function usePinball(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<PinballState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [hud, setHud] = useState<PinballHud>({ phase: "ready", balls: BALLS, multiplier: 1 });
  const widthRef = useCanvasWidth(canvasRef);
  // 押している指・マウス（pointerId → 左右）と、押しているキー
  const pointersRef = useRef(new Map<number, Side>());
  const keysRef = useRef(new Set<string>());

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

  const handleEvents = useCallback((events: PinballEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, events);
    if (events.some((event) => "points" in event)) callbacksRef.current.onScoreChange(state.score);
    setHud((hud) => {
      const next = hudOf(state);
      return hud.phase === next.phase && hud.balls === next.balls && hud.multiplier === next.multiplier ? hud : next;
    });
    if (events.some((event) => event.type === "over")) {
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  // 押している指・キーから、フリッパーと打ち出しの状態を決め直す
  const syncInputs = useCallback(() => {
    const state = stateRef.current!;
    if (pausedRef.current) return;
    const sides = new Set(pointersRef.current.values());
    const keys = keysRef.current;
    const left = sides.has("left") || [...keys].some((key) => LEFT_KEYS.has(key));
    const right = sides.has("right") || [...keys].some((key) => RIGHT_KEYS.has(key));
    const launching = pointersRef.current.size > 0 || [...keys].some((key) => LAUNCH_KEYS.has(key));
    const events = [...setFlipper(state, "left", left), ...setFlipper(state, "right", right)];
    if (launching) startCharge(state);
    else events.push(...releaseCharge(state));
    handleEvents(events);
  }, [handleEvents]);

  // 一時停止したら、押しているものを全部離したことにする（再開したとき勝手に動かないように）
  useEffect(() => {
    if (!paused) return;
    pointersRef.current.clear();
    keysRef.current.clear();
    const state = stateRef.current!;
    setFlipper(state, "left", false);
    setFlipper(state, "right", false);
    state.charge = null;
  }, [paused]);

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
        const events: PinballEvent[] = [];
        const steps = accumulateSteps(accumulator, dt, STEP, 64);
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

  useEffect(() => {
    const keys = keysRef.current;
    function isGameKey(key: string) {
      return LEFT_KEYS.has(key) || RIGHT_KEYS.has(key) || LAUNCH_KEYS.has(key);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (!isGameKey(event.key)) return;
      event.preventDefault();
      if (event.repeat) return;
      primeAudio();
      keys.add(event.key);
      syncInputs();
    }
    function onKeyUp(event: KeyboardEvent) {
      if (!keys.delete(event.key)) return;
      syncInputs();
    }
    function onBlur() {
      keys.clear();
      syncInputs();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [syncInputs]);

  // 指・マウス: 押した位置が台の左半分なら左、右半分なら右のフリッパー。玉がレーンにあれば、離すと打ち出す
  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.target instanceof Element && event.target.closest("button")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const side: Side = event.clientX - rect.left < rect.width / 2 ? "left" : "right";
      event.currentTarget.setPointerCapture(event.pointerId);
      primeAudio();
      pointersRef.current.set(event.pointerId, side);
      syncInputs();
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (!pointersRef.current.delete(event.pointerId)) return;
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      syncInputs();
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (!pointersRef.current.delete(event.pointerId)) return;
      syncInputs();
    },
  };

  return { hud, pointerHandlers };
}
