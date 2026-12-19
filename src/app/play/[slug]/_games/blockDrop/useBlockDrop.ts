import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { AUTO_REPEAT_DELAY, AUTO_REPEAT_INTERVAL, MAX_FRAME_DELTA } from "@/app/play/[slug]/_games/blockDrop/constants";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  addEffects,
  createEffects,
  drawFrame,
  updateEffects,
  type Effects,
  type FieldLayout,
} from "@/app/play/[slug]/_games/blockDrop/draw";
import {
  createInitialState,
  hardDrop,
  hold,
  move,
  rotate,
  start,
  tick,
  type BlockDropState,
  type StepResult,
} from "@/app/play/[slug]/_games/blockDrop/logic";
import {
  playClear,
  playGameOver,
  playHardDrop,
  playHold,
  playLevelUp,
  playLock,
  playMove,
  playRotate,
} from "@/app/play/[slug]/_games/blockDrop/sounds";

// ready: 最初の操作待ち / playing: プレイ中 / over: 終了
export type BlockDropPhase = "ready" | "playing" | "over";
// 押している間続く操作（left / right / softDrop）と、押した瞬間だけの操作
export type BlockDropAction = "left" | "right" | "softDrop" | "rotateRight" | "rotateLeft" | "hardDrop" | "hold";

const KEY_ACTIONS: Record<string, BlockDropAction> = {
  ArrowLeft: "left",
  a: "left",
  ArrowRight: "right",
  d: "right",
  ArrowDown: "softDrop",
  s: "softDrop",
  ArrowUp: "rotateRight",
  w: "rotateRight",
  x: "rotateRight",
  z: "rotateLeft",
  " ": "hardDrop",
  c: "hold",
  Shift: "hold",
};

// Canvas の表示の大きさ（大きさは BlockDropGame が CSS で決める）に合わせ、devicePixelRatio 倍で描く
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const widthRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      widthRef.current = width;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);

  return widthRef;
}

// 起きたことに合わせて効果音を鳴らす
function playEventSounds(events: StepResult["events"]) {
  const hardDropped = events.some((event) => event.type === "hardDrop");
  for (const event of events) {
    if (event.type === "lock" && !hardDropped) playLock();
    else if (event.type === "hardDrop") playHardDrop();
    else if (event.type === "clear") playClear(event.rows.length, event.combo);
    else if (event.type === "levelUp") playLevelUp();
    else if (event.type === "gameOver") playGameOver();
  }
}

export function useBlockDrop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  layout: FieldLayout,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const gameRef = useRef<BlockDropState | null>(null);
  if (gameRef.current === null) {
    gameRef.current = createInitialState();
  }
  const effectsRef = useRef<Effects | null>(null);
  if (effectsRef.current === null) {
    effectsRef.current = createEffects();
  }
  const [phase, setPhase] = useState<BlockDropPhase>("ready");
  const phaseRef = useRef<BlockDropPhase>("ready");
  const widthRef = useCanvasWidth(canvasRef);
  const layoutRef = useRef(layout);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  // 押している操作。左右は最後に押したほうを優先し、押し続けると連続で動かす
  const heldRef = useRef({ left: false, right: false, softDrop: false });
  const directionRef = useRef<-1 | 0 | 1>(0);
  const repeatRef = useRef({ delay: 0, interval: 0 });

  // ゲームループの effect を作り直さずに最新の値を参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
    // 止めている間に指やキーを離しても、押しっぱなしの扱いにならないようにする
    if (paused) {
      heldRef.current = { left: false, right: false, softDrop: false };
      directionRef.current = 0;
    }
  }, [paused, onScoreChange, onGameOver]);

  const changePhase = useCallback((next: BlockDropPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // 新しい状態を反映し、演出・得点・終了を外枠に伝える
  const commit = useCallback(
    ({ state, events }: StepResult) => {
      const before = gameRef.current!;
      gameRef.current = state;
      if (events.length > 0) {
        addEffects(effectsRef.current!, events, before);
        playEventSounds(events);
      }
      if (state.score !== before.score) {
        callbacksRef.current.onScoreChange(state.score);
      }
      if (state.over && phaseRef.current !== "over") {
        changePhase("over");
        callbacksRef.current.onGameOver(state.score);
      }
    },
    [changePhase],
  );

  const startGame = useCallback(() => {
    // スマホでは、押したときと離したときの両方で呼ばないと音を鳴らせるようにならない
    primeAudio();
    if (pausedRef.current || phaseRef.current !== "ready") return;
    gameRef.current = start(gameRef.current!);
    changePhase("playing");
  }, [changePhase]);

  const press = useCallback(
    (action: BlockDropAction) => {
      primeAudio();
      if (pausedRef.current) return;
      // 最初の操作でスタートする（その操作自体は行わない）
      if (phaseRef.current === "ready") {
        startGame();
        return;
      }
      if (phaseRef.current !== "playing") return;
      const state = gameRef.current!;
      switch (action) {
        case "left":
        case "right": {
          heldRef.current[action] = true;
          const dx = action === "left" ? -1 : 1;
          directionRef.current = dx;
          repeatRef.current = { delay: 0, interval: 0 };
          const result = move(state, dx);
          if (result.moved) playMove();
          commit({ state: result.state, events: [] });
          break;
        }
        case "softDrop":
          heldRef.current.softDrop = true;
          break;
        case "rotateRight":
        case "rotateLeft": {
          const result = rotate(state, action === "rotateRight" ? 1 : -1);
          if (result.rotated) playRotate();
          commit({ state: result.state, events: [] });
          break;
        }
        case "hardDrop":
          commit(hardDrop(state));
          break;
        case "hold": {
          const next = hold(state);
          if (next !== state) playHold();
          commit({ state: next, events: [] });
          break;
        }
      }
    },
    [commit, startGame],
  );

  const release = useCallback((action: BlockDropAction) => {
    primeAudio();
    if (action === "left" || action === "right") {
      heldRef.current[action] = false;
      const other = action === "left" ? "right" : "left";
      // もう片方を押したままなら、そちらへの連続移動に切り替える
      directionRef.current = heldRef.current[other] ? (other === "left" ? -1 : 1) : 0;
      repeatRef.current = { delay: 0, interval: 0 };
    } else if (action === "softDrop") {
      heldRef.current.softDrop = false;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const effects = effectsRef.current!;

      if (!pausedRef.current && phaseRef.current === "playing") {
        // 左右の連続移動
        const direction = directionRef.current;
        if (direction !== 0) {
          const repeat = repeatRef.current;
          repeat.delay += dt;
          if (repeat.delay >= AUTO_REPEAT_DELAY) {
            repeat.interval += dt;
            let state = gameRef.current!;
            let moved = false;
            while (repeat.interval >= AUTO_REPEAT_INTERVAL) {
              repeat.interval -= AUTO_REPEAT_INTERVAL;
              const result = move(state, direction);
              state = result.state;
              moved ||= result.moved;
            }
            if (moved) playMove();
            gameRef.current = state;
          }
        }
        commit(tick(gameRef.current!, dt, heldRef.current.softDrop));
      }
      if (!pausedRef.current) {
        updateEffects(effects, dt);
      }

      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, layoutRef.current, gameRef.current!, effects);
      }
      frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, commit]);

  // キーボード。キーを押しっぱなしにしたときのブラウザの繰り返しは使わず、連続移動はゲームループで行う
  useEffect(() => {
    function actionOf(event: KeyboardEvent): BlockDropAction | undefined {
      return KEY_ACTIONS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    }
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
      // ボタン上のスペース・Enter はボタンのクリックとして扱う
      if (isTyping || target instanceof HTMLButtonElement || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const action = actionOf(event);
      if (!action) {
        return;
      }
      event.preventDefault();
      if (!event.repeat) {
        press(action);
      }
    }
    function handleKeyUp(event: KeyboardEvent) {
      const action = actionOf(event);
      if (action) {
        release(action);
      }
    }
    // ウィンドウを離れたときにキーが押しっぱなしの扱いにならないようにする
    function handleBlur() {
      heldRef.current = { left: false, right: false, softDrop: false };
      directionRef.current = 0;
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

  return { phase, press, release, startGame };
}
