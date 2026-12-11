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
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  PAR_PER_COLOR,
  POUR_TIME,
  TIME_WARNING,
} from "@/app/play/[slug]/_games/colorSort/constants";
import { LIQUIDS, drawFrame } from "@/app/play/[slug]/_games/colorSort/draw";
import { BOTTLE_HEIGHT, hitBottle, layoutBottles } from "@/app/play/[slug]/_games/colorSort/layout";
import {
  createInitialState,
  deselect,
  start,
  step,
  tap,
  undo,
  type SortEvent,
  type SortPhase,
  type SortState,
} from "@/app/play/[slug]/_games/colorSort/logic";
import {
  playClear,
  playComplete,
  playInvalid,
  playPour,
  playSelect,
  playTick,
  playTimeUp,
  playUndo,
} from "@/app/play/[slug]/_games/colorSort/sounds";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.05;
// ビンを選ぶキー（左のビンから順に）。0 は10本目、- は11本目
const BOTTLE_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-"];
const UNDO_KEYS = ["z", "Z", "Backspace"];
const CONFETTI = ["#f43f5e", "#f59e0b", "#facc15", "#22c55e", "#06b6d4", "#8b5cf6"];

// 画面の上に出す、ステージ・手数など（毎フレームは変わらないもの）
export type SortHud = { phase: SortPhase; stage: number; moves: number; par: number; canUndo: boolean };

function hudOf(state: SortState): SortHud {
  return {
    phase: state.phase,
    stage: state.stage,
    moves: state.moves,
    par: state.colors * PAR_PER_COLOR,
    canUndo: state.phase === "playing" && state.history.length > 0,
  };
}

// 時間差で出す演出（注ぎ終わったときのきらきらなど）
type Delayed = { at: number; run: () => void };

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

export function useColorSort(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<SortState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [hud, setHud] = useState<SortHud>(() => hudOf(createInitialState()));
  const widthRef = useCanvasWidth(canvasRef);
  // 指で操作する端末か（案内の文と、ビンの番号の表示を変える）
  const touchRef = useRef(typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  // 一時停止中は止まる時計と、時間差の演出
  const clockRef = useRef(0);
  const stageStartRef = useRef(0);
  const delayedRef = useRef<Delayed[]>([]);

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

  const later = useCallback((delay: number, run: () => void) => {
    delayedRef.current.push({ at: clockRef.current + delay, run });
  }, []);

  const handleEvents = useCallback(
    (events: SortEvent[]) => {
      const state = stateRef.current!;
      const effects = effectsRef.current!;
      const slots = layoutBottles(state.bottles.length);
      for (const event of events) {
        switch (event.type) {
          case "select":
            playSelect();
            break;
          case "invalid":
            playInvalid();
            shake(effects, 3, 0.18);
            break;
          case "undo":
            playUndo();
            break;
          case "pour": {
            playPour(event.amount);
            if (event.completed) {
              playComplete();
              const slot = slots[event.to];
              later(POUR_TIME, () => {
                const y = slot.bottom - BOTTLE_HEIGHT / 2;
                addRing(effects, slot.x, y, { color: "#ffffff", radius: 40, width: 3, life: 0.45 });
                burst(effects, slot.x, y, { color: LIQUIDS[event.color].light, count: 14, speed: 130, size: 3 });
              });
            }
            break;
          }
          case "clear":
            playClear();
            callbacksRef.current.onScoreChange(state.score);
            later(POUR_TIME * 0.8, () => {
              for (let i = 0; i < 5; i++) {
                burst(effects, 30 + i * 60, 90, {
                  color: CONFETTI[i % CONFETTI.length],
                  count: 14,
                  speed: 220,
                  size: 4,
                  life: 1.1,
                  gravity: 260,
                });
              }
              addPopup(effects, 150, 186, `+${event.points + event.bonus}点`, { color: "#f59e0b", size: 18 });
              addPopup(effects, 240, 48, `+${event.time}秒`, { color: "#16a34a", size: 15 });
            });
            break;
          case "stage":
            stageStartRef.current = clockRef.current;
            break;
          case "over": {
            playTimeUp();
            shake(effects, 6, 0.35);
            const finalScore = state.score;
            window.setTimeout(() => {
              if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
            }, GAME_OVER_DELAY_MS);
            break;
          }
        }
      }
      setHud(hudOf(state));
    },
    [later],
  );

  // 始める前ならスタートする（スタートしたら true）
  const startIfReady = useCallback(() => {
    const state = stateRef.current!;
    if (state.phase !== "ready") return false;
    start(state);
    stageStartRef.current = clockRef.current;
    setHud(hudOf(state));
    return true;
  }, []);

  const tapBottle = useCallback(
    (index: number) => {
      if (pausedRef.current) return;
      primeAudio();
      if (startIfReady()) return;
      const state = stateRef.current!;
      // 注いでいる最中は、次の操作を受けつけない
      if (state.pour) return;
      handleEvents(tap(state, index));
    },
    [handleEvents, startIfReady],
  );

  const undoMove = useCallback(() => {
    if (pausedRef.current) return;
    const state = stateRef.current!;
    if (state.pour) return;
    handleEvents(undo(state));
  }, [handleEvents]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const index = BOTTLE_KEYS.indexOf(event.key);
      if (index >= 0) {
        event.preventDefault();
        tapBottle(index);
      } else if (UNDO_KEYS.includes(event.key)) {
        event.preventDefault();
        undoMove();
      } else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        if (pausedRef.current) return;
        primeAudio();
        startIfReady();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tapBottle, undoMove, startIfReady]);

  // ゲームループ
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current) {
        const before = Math.ceil(state.timeLeft);
        const events = step(state, dt);
        clockRef.current += dt;
        const after = Math.ceil(state.timeLeft);
        if (state.phase === "playing" && after < before && after <= TIME_WARNING) playTick();
        if (events.length > 0) handleEvents(events);
        const due = delayedRef.current.filter((item) => item.at <= clockRef.current);
        if (due.length > 0) {
          delayedRef.current = delayedRef.current.filter((item) => item.at > clockRef.current);
          due.forEach((item) => item.run());
        }
        updateCanvasEffects(effectsRef.current!, dt);
      }
      if (widthRef.current > 0) {
        const ratio = canvas!.width / FIELD_WIDTH;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, state, effectsRef.current!, {
          touch: touchRef.current,
          clock: clockRef.current,
          stageAge: clockRef.current - stageStartRef.current,
        });
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents]);

  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
      if (event.button !== 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * FIELD_WIDTH;
      const y = ((event.clientY - rect.top) / rect.height) * FIELD_HEIGHT;
      const state = stateRef.current!;
      const index = hitBottle(state.bottles.length, x, y);
      if (index !== null) {
        tapBottle(index);
        return;
      }
      if (pausedRef.current) return;
      primeAudio();
      if (startIfReady()) return;
      // ビンのない所を押したら、選ぶのをやめる
      deselect(state);
    },
  };

  return { hud, pointerHandlers, undoMove };
}
