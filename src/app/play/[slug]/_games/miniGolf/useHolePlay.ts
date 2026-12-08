import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  addPopup,
  addRing,
  burst,
  createCanvasEffects,
  updateCanvasEffects,
  type CanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import { accumulateSteps } from "@/app/play/[slug]/_games/circlePhysics";
import { FIELD_HEIGHT, FIELD_WIDTH, STEP } from "@/app/play/[slug]/_games/miniGolf/constants";
import { drawFrame, type Aim } from "@/app/play/[slug]/_games/miniGolf/draw";
import type { Hole } from "@/app/play/[slug]/_games/miniGolf/holes";
import {
  createHoleState,
  scoreName,
  shoot,
  shotPower,
  step,
  type HoleEvent,
  type HolePhase,
  type HoleState,
} from "@/app/play/[slug]/_games/miniGolf/logic";
import {
  playBumper,
  playCup,
  playLip,
  playPutt,
  playSplash,
  playWall,
  playWarp,
} from "@/app/play/[slug]/_games/miniGolf/sounds";

const MAX_FRAME_DELTA = 0.1;

export type HoleHud = { phase: HolePhase; strokes: number };

type HoleCallbacks = {
  // 玉が止まった（カップに入らなかった）
  onStop?: (strokes: number) => void;
  onSunk?: (strokes: number) => void;
};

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

function playEvents(effects: CanvasEffects, state: HoleState, events: HoleEvent[], lastLip: { time: number }) {
  for (const event of events) {
    switch (event.type) {
      case "shot":
        playPutt(event.power);
        break;
      case "wall":
        playWall(event.impact);
        break;
      case "lip": {
        const now = performance.now();
        if (now - lastLip.time > 250) playLip();
        lastLip.time = now;
        break;
      }
      case "sunk": {
        const { cup, par } = state.hole;
        burst(effects, cup.x, cup.y, { color: "#fde047", count: 18, speed: 170, size: 2.5 });
        addRing(effects, cup.x, cup.y, { color: "#ffffff", radius: 30, width: 3, life: 0.45 });
        const good = event.strokes === 1 ? 3 : Math.max(0, Math.min(2, par - event.strokes + 1));
        addPopup(effects, cup.x, Math.max(28, cup.y - 30), scoreName(event.strokes, par), {
          color: "#ffffff",
          size: event.strokes < par ? 20 : 16,
          life: 1.4,
        });
        playCup(good);
        break;
      }
      case "water":
        burst(effects, event.x, event.y, { color: "#7dd3fc", count: 14, speed: 120, size: 2.5 });
        addRing(effects, event.x, event.y, { color: "#e0f2fe", radius: 22, width: 2, life: 0.5 });
        addPopup(effects, state.ball.x, Math.max(28, state.ball.y - 22), "池ポチャ +1", {
          color: "#ffffff",
          size: 14,
          life: 1.2,
        });
        playSplash();
        break;
      case "bumper":
        addRing(effects, event.x, event.y, { color: "#fbcfe8", radius: event.r + 10, width: 3, life: 0.25 });
        playBumper();
        break;
      case "warp":
        addRing(effects, event.from.x, event.from.y, { color: "#d8b4fe", radius: 20, width: 2, life: 0.35 });
        addRing(effects, event.to.x, event.to.y, { color: "#d8b4fe", radius: 20, width: 2, life: 0.35 });
        playWarp();
        break;
      case "stop":
        break;
    }
  }
}

// 1つのホールを遊ぶ（ゲームループ・引っぱって打つ入力）。最初からやり直すときは、呼ぶ側で key を変えて作り直す
export function useHolePlay(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  hole: Hole,
  { onStop, onSunk }: HoleCallbacks,
  { enabled, showHint }: { enabled: boolean; showHint: boolean },
) {
  // ホールが変わったら、呼ぶ側で key を変えて作り直す（ここではホールの最初の状態だけ作る）
  const stateRef = useRef<HoleState | null>(null);
  if (stateRef.current === null) stateRef.current = createHoleState(hole);
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const aimRef = useRef<Aim>(null);
  // 引っぱり始めた位置（画面の座標）と、そのときの pointerId
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [hud, setHud] = useState<HoleHud>({ phase: "aim", strokes: 0 });
  const widthRef = useCanvasWidth(canvasRef);
  const callbacksRef = useRef({ onStop, onSunk });
  const settingsRef = useRef({ enabled, showHint });
  useEffect(() => {
    callbacksRef.current = { onStop, onSunk };
    settingsRef.current = { enabled, showHint };
  }, [onStop, onSunk, enabled, showHint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    const accumulator = { time: 0 };
    const lastLip = { time: 0 };

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current;
      const effects = effectsRef.current;
      if (state && effects) {
        const events: HoleEvent[] = [];
        const steps = accumulateSteps(accumulator, dt, STEP, 64);
        for (let i = 0; i < steps; i++) events.push(...step(state));
        updateCanvasEffects(effects, dt);
        if (events.length > 0) {
          playEvents(effects, state, events, lastLip);
          setHud((hud) =>
            hud.phase === state.phase && hud.strokes === state.strokes
              ? hud
              : { phase: state.phase, strokes: state.strokes },
          );
          for (const event of events) {
            if (event.type === "sunk") callbacksRef.current.onSunk?.(event.strokes);
            if (event.type === "stop") callbacksRef.current.onStop?.(state.strokes);
          }
        }
        const width = widthRef.current;
        if (width > 0) {
          const ratio = canvas!.width / width;
          ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
          drawFrame(ctx!, width, state, aimRef.current, effects, now / 1000, settingsRef.current.showHint);
        }
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef]);

  // 画面のどこを押してもよい。引っぱった向きと逆へ、引っぱった長さの強さで打つ
  function aimFrom(event: PointerEvent<HTMLElement>): Aim {
    const drag = dragRef.current;
    if (!drag) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = rect.width / FIELD_WIDTH || 1;
    const pullX = (event.clientX - drag.x) / scale;
    const pullY = (event.clientY - drag.y) / scale;
    const length = Math.hypot(pullX, pullY);
    const power = shotPower(length);
    if (power === null) return null;
    return { dx: -pullX / length, dy: -pullY / length, power };
  }

  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const state = stateRef.current;
      if (!settingsRef.current.enabled || !state || state.phase !== "aim" || dragRef.current) return;
      if (event.target instanceof Element && event.target.closest("button")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      primeAudio();
      dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      aimRef.current = null;
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (dragRef.current?.id !== event.pointerId) return;
      aimRef.current = aimFrom(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (dragRef.current?.id !== event.pointerId) return;
      const aim = aimFrom(event);
      dragRef.current = null;
      aimRef.current = null;
      primeAudio();
      const state = stateRef.current;
      if (!aim || !state || !settingsRef.current.enabled) return;
      const events = shoot(state, aim.dx, aim.dy, aim.power);
      if (events.length === 0) return;
      setHud({ phase: state.phase, strokes: state.strokes });
      playEvents(effectsRef.current!, state, events, { time: 0 });
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (dragRef.current?.id !== event.pointerId) return;
      dragRef.current = null;
      aimRef.current = null;
    },
  };

  return { hud, pointerHandlers };
}
