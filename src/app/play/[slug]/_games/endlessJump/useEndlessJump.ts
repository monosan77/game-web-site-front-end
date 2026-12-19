import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  MAX_FRAME_DELTA,
} from "@/app/play/[slug]/_games/endlessJump/constants";
import {
  addEffects,
  createEffects,
  drawFrame,
  recordTrail,
  updateEffects,
  type Effects,
} from "@/app/play/[slug]/_games/endlessJump/draw";
import {
  areaOf,
  createInitialState,
  distanceOf,
  pressJump,
  releaseJump,
  scoreOf,
  update,
  type RunnerEvent,
  type RunnerState,
} from "@/app/play/[slug]/_games/endlessJump/logic";
import { playArea, playCoin, playJump, playLand, playMiss } from "@/app/play/[slug]/_games/endlessJump/sounds";

// 起きたことに合わせて効果音を鳴らす
function playEventSounds(events: RunnerEvent[]) {
  for (const event of events) {
    if (event.type === "jump") playJump(event.double);
    else if (event.type === "land") playLand(event.impact);
    else if (event.type === "coin") playCoin();
    else if (event.type === "area") playArea();
    else if (event.type === "miss") playMiss(event.cause);
  }
}

// 盤面の上に表示する情報
export type RunnerHud = { distance: number; coins: number; area: number };

function hudOf(state: RunnerState): RunnerHud {
  const distance = Math.floor(distanceOf(state));
  return { distance, coins: state.coins, area: areaOf(distance) };
}

const JUMP_KEYS = [" ", "ArrowUp", "w", "W"];

// Canvas を親要素の幅に合わせ（高さは盤面の比率から決める）、devicePixelRatio 倍で描く
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const widthRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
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

export function useEndlessJump(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const gameRef = useRef<RunnerState | null>(null);
  if (gameRef.current === null) {
    gameRef.current = createInitialState();
  }
  const effectsRef = useRef<Effects | null>(null);
  if (effectsRef.current === null) {
    effectsRef.current = createEffects();
  }
  const [hud, setHud] = useState<RunnerHud>({ distance: 0, coins: 0, area: 0 });
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const widthRef = useCanvasWidth(canvasRef);
  // キーと指・マウスのどちらかで押しているか（両方離したら「離した」にする）
  const pressingRef = useRef({ key: false, pointer: false });

  // ゲームループの effect を作り直さずに最新の値を参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const commit = useCallback((state: RunnerState, events: RunnerEvent[]) => {
    const before = gameRef.current!;
    gameRef.current = state;
    if (events.length > 0) {
      addEffects(effectsRef.current!, events, state);
      playEventSounds(events);
    }
    const score = scoreOf(state);
    if (score !== scoreOf(before)) {
      callbacksRef.current.onScoreChange(score);
    }
    if (state.started && !before.started) {
      setStarted(true);
    }
    if (state.over && !before.over) {
      setOver(true);
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(score);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  const press = useCallback(
    (source: "key" | "pointer") => {
      // スマホでは、押したときと離したときの両方で呼ばないと音を鳴らせるようにならない
      primeAudio();
      const wasPressing = pressingRef.current.key || pressingRef.current.pointer;
      pressingRef.current[source] = true;
      if (pausedRef.current || wasPressing) return;
      const result = pressJump(gameRef.current!);
      commit(result.state, result.events);
    },
    [commit],
  );

  const release = useCallback((source: "key" | "pointer") => {
    primeAudio();
    pressingRef.current[source] = false;
    if (pressingRef.current.key || pressingRef.current.pointer) return;
    gameRef.current = releaseJump(gameRef.current!);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();
    let lastHud = hudOf(gameRef.current!);

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const effects = effectsRef.current!;

      if (!pausedRef.current) {
        const result = update(gameRef.current!, dt);
        commit(result.state, result.events);
        updateEffects(effects, dt);
        recordTrail(effects, result.state, dt);
        const nextHud = hudOf(result.state);
        if (nextHud.distance !== lastHud.distance || nextHud.coins !== lastHud.coins) {
          lastHud = nextHud;
          setHud(nextHud);
        }
      }

      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, gameRef.current!, effects);
      }
      frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, commit]);

  // キーボード: スペース / ↑ / W でジャンプ。押し続けると高く跳ぶ
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
      if (isTyping || target instanceof HTMLButtonElement || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (!JUMP_KEYS.includes(event.key)) {
        return;
      }
      event.preventDefault();
      if (!event.repeat) {
        press("key");
      }
    }
    function handleKeyUp(event: KeyboardEvent) {
      if (JUMP_KEYS.includes(event.key)) {
        release("key");
      }
    }
    // ウィンドウを離れたときにキーが押しっぱなしの扱いにならないようにする
    function handleBlur() {
      release("key");
      release("pointer");
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [press, release]);

  // 指・マウス: 盤面のどこを押してもジャンプ
  const pointerHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      press("pointer");
    },
    onPointerUp: () => release("pointer"),
    onPointerCancel: () => release("pointer"),
    onContextMenu: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
  };

  return { hud, started, over, pointerHandlers };
}
