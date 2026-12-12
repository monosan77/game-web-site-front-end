import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type RefObject,
} from "react";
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
  AIM_TURN_SPEED,
  BALL_COLORS,
  BALL_RADIUS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  FOUL_PENALTY,
  RAIL,
  STEP,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "@/app/play/[slug]/_games/billiards/constants";
import { drawFrame } from "@/app/play/[slug]/_games/billiards/draw";
import {
  createInitialState,
  cueBall,
  multiplierFor,
  remainingBalls,
  shoot,
  step,
  type BilliardsEvent,
  type BilliardsState,
  type Phase,
} from "@/app/play/[slug]/_games/billiards/logic";
import {
  playClack,
  playCushion,
  playMiss,
  playPocket,
  playRack,
  playScore,
  playShot,
} from "@/app/play/[slug]/_games/billiards/sounds";

export type BilliardsHud = {
  phase: Phase;
  rack: number;
  shotsLeft: number;
  // 次に落としたときの倍率
  multiplier: number;
  remaining: number;
  isBreak: boolean;
};

const MAX_FRAME_DELTA = 0.1;
// 微調整（Shift キー・画面のボタン）のときの回る速さ（ラジアン/秒）
const FINE_TURN_SPEED = 0.08;
// スペースキーを押し続けたとき、強さが 0 → 1 になるまでの秒数（1 を超えると戻る）
const CHARGE_SECONDS = 1.4;
// これより弱い強さで離したら、打たずにやめる
const MIN_RELEASE_POWER = 0.03;

const hudOf = (state: BilliardsState): BilliardsHud => ({
  phase: state.phase,
  rack: state.rack,
  shotsLeft: state.shotsLeft,
  multiplier: multiplierFor(state.chain + 1),
  remaining: remainingBalls(state),
  isBreak: state.isBreak,
});

const sameHud = (a: BilliardsHud, b: BilliardsHud) =>
  a.phase === b.phase &&
  a.rack === b.rack &&
  a.shotsLeft === b.shotsLeft &&
  a.multiplier === b.multiplier &&
  a.remaining === b.remaining &&
  a.isBreak === b.isBreak;

function playEvents(effects: CanvasEffects, state: BilliardsState, events: BilliardsEvent[]) {
  // 玉どうし・クッションの音は、1コマに何回あっても一番強い1回だけ鳴らす
  let clack = 0;
  let cushion = 0;
  for (const event of events) {
    switch (event.type) {
      case "shot":
        playShot(event.power);
        break;
      case "clack":
        clack = Math.max(clack, event.impact);
        break;
      case "cushion":
        cushion = Math.max(cushion, event.impact);
        break;
      case "pocket": {
        const color = event.id === 0 ? "#f8fafc" : BALL_COLORS[(event.id - 1) % 8];
        burst(effects, event.x, event.y, { color, count: 10, speed: 90, size: 2.5 });
        addRing(effects, event.x, event.y, { color, radius: 22, width: 2.5, life: 0.4 });
        playPocket();
        break;
      }
      case "score": {
        const cue = cueBall(state);
        const text = event.multiplier > 1 ? `+${event.points}（×${event.multiplier}）` : `+${event.points}`;
        addPopup(effects, cue.x, cue.y - 22, text, { color: "#fde68a", size: 13, life: 1.1 });
        playScore(event.multiplier);
        break;
      }
      case "miss": {
        const text = `${event.reason === "scratch" ? "ファウル：手玉イン" : "ファウル：空振り"}（−${FOUL_PENALTY}打）`;
        addPopup(effects, TABLE_WIDTH / 2, TABLE_HEIGHT / 2, text, { color: "#fca5a5", size: 18, life: 1.4 });
        shake(effects, 4, 0.3);
        playMiss();
        break;
      }
      case "empty":
        if (event.chainLost) {
          const cue = cueBall(state);
          addPopup(effects, cue.x, cue.y - 22, "倍率リセット", { color: "#cbd5e1", size: 11, life: 1 });
        }
        break;
      case "rack":
        addPopup(effects, TABLE_WIDTH / 2, TABLE_HEIGHT / 2 - 30, "ラッククリア！", {
          color: "#fde68a",
          size: 22,
          life: 1.6,
        });
        addPopup(effects, TABLE_WIDTH / 2, TABLE_HEIGHT / 2, `+${event.bonus}`, {
          color: "#fde68a",
          size: 18,
          life: 1.6,
        });
        shake(effects, 3, 0.3);
        playRack();
        break;
      case "over":
        break;
    }
  }
  if (clack > 30) playClack(clack);
  if (cushion > 0) playCushion(cushion);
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
      canvas.height = Math.round(entry.contentRect.height * ratio);
      widthRef.current = width;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);
  return widthRef;
}

// 画面が横長なら、台を横向きにする（PC・タブレットやスマホの横持ちで、台を大きく見せる）
const LANDSCAPE_QUERY = "(orientation: landscape)";
function subscribeLandscape(onChange: () => void) {
  const query = window.matchMedia(LANDSCAPE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function useHorizontal() {
  return useSyncExternalStore(
    subscribeLandscape,
    () => window.matchMedia(LANDSCAPE_QUERY).matches,
    () => false,
  );
}

export function useBilliards(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const stateRef = useRef<BilliardsState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const [hud, setHud] = useState<BilliardsHud>(() => hudOf(createInitialState()));
  const [power, setPowerState] = useState(0);
  // 一時停止したら、バーの強さの表示も 0 に戻す（描画中に前の値と比べて直す）
  const [wasPaused, setWasPaused] = useState(paused);
  if (wasPaused !== paused) {
    setWasPaused(paused);
    if (paused) setPowerState(0);
  }
  const widthRef = useCanvasWidth(canvasRef);
  const horizontal = useHorizontal();
  const horizontalRef = useRef(horizontal);
  useEffect(() => {
    horizontalRef.current = horizontal;
  }, [horizontal]);

  // 狙い（真上が −π/2）と、引いている強さ（描画とループで使う）
  const angleRef = useRef(-Math.PI / 2);
  const powerRef = useRef(0);
  // 回している向き（-1・0・1）と、細かく回すか
  const turnRef = useRef({ keys: 0, buttons: 0, fine: false });
  // スペースキーで強さをためているか（ためた時間）
  const chargeRef = useRef<number | null>(null);
  const aimPointerRef = useRef<number | null>(null);
  const powerPointerRef = useRef<number | null>(null);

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

  const setPower = useCallback((value: number) => {
    powerRef.current = value;
    setPowerState(value);
  }, []);

  const handleEvents = useCallback((events: BilliardsEvent[]) => {
    if (events.length === 0) return;
    const state = stateRef.current!;
    playEvents(effectsRef.current!, state, events);
    if (events.some((event) => event.type === "score" || event.type === "rack")) {
      callbacksRef.current.onScoreChange(state.score);
    }
    setHud((hud) => {
      const next = hudOf(state);
      return sameHud(hud, next) ? hud : next;
    });
    if (events.some((event) => event.type === "over")) {
      const finalScore = state.score;
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
      }, GAME_OVER_DELAY_MS);
    }
  }, []);

  // ためた強さで打つ（弱すぎるときは打たずにやめる）
  const release = useCallback(() => {
    const value = powerRef.current;
    chargeRef.current = null;
    powerPointerRef.current = null;
    setPower(0);
    if (pausedRef.current || value < MIN_RELEASE_POWER) return;
    handleEvents(shoot(stateRef.current!, angleRef.current, value));
  }, [handleEvents, setPower]);

  // 一時停止したら、押しているものを全部離したことにする（再開したとき勝手に打たないように）
  useEffect(() => {
    if (!paused) return;
    turnRef.current = { keys: 0, buttons: 0, fine: false };
    chargeRef.current = null;
    aimPointerRef.current = null;
    powerPointerRef.current = null;
    powerRef.current = 0;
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
        // 狙いを回す
        const turn = turnRef.current;
        if (state.phase === "aim") {
          if (turn.buttons !== 0) angleRef.current += turn.buttons * FINE_TURN_SPEED * dt;
          if (turn.keys !== 0) angleRef.current += turn.keys * (turn.fine ? FINE_TURN_SPEED : AIM_TURN_SPEED) * dt;
          // スペースキーでためる（1 を超えたら戻ってくる）
          if (chargeRef.current !== null) {
            chargeRef.current += dt;
            const phase = (chargeRef.current / CHARGE_SECONDS) % 2;
            setPower(phase <= 1 ? phase : 2 - phase);
          }
        }
        const events: BilliardsEvent[] = [];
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
        drawFrame(
          ctx!,
          width,
          state,
          { angle: angleRef.current, power: powerRef.current },
          effectsRef.current!,
          horizontalRef.current,
        );
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef, handleEvents, setPower]);

  // キーボード: ←→ で狙い（Shift で細かく）、スペースを押してためて離して打つ
  useEffect(() => {
    const keys = new Set<string>();
    const sync = (shift: boolean) => {
      turnRef.current.keys = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      turnRef.current.fine = shift;
    };
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, button")) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        keys.add(event.key);
        sync(event.shiftKey);
        return;
      }
      if (event.key === "Shift") {
        sync(true);
        return;
      }
      if (event.key !== " ") return;
      event.preventDefault();
      if (event.repeat || pausedRef.current || stateRef.current!.phase !== "aim") return;
      primeAudio();
      chargeRef.current = 0;
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        keys.delete(event.key);
        sync(event.shiftKey);
      } else if (event.key === "Shift") {
        sync(false);
      } else if (event.key === " " && chargeRef.current !== null) {
        release();
      }
    }
    function onBlur() {
      keys.clear();
      sync(false);
      chargeRef.current = null;
      setPower(0);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [release, setPower]);

  // 台を押した・なぞった位置の方へ狙いを向ける（手玉のすぐ近くは向きが暴れるので無視する）
  const aimAt = useCallback((event: PointerEvent<HTMLElement>) => {
    const state = stateRef.current!;
    if (pausedRef.current || state.phase !== "aim") return;
    const rect = event.currentTarget.getBoundingClientRect();
    // 横向きのときは、画面の X が台の縦（右が奥）、Y が台の横になる
    const horizontal = horizontalRef.current;
    const scale = rect.width / (horizontal ? FIELD_HEIGHT : FIELD_WIDTH);
    const sx = (event.clientX - rect.left) / scale;
    const sy = (event.clientY - rect.top) / scale;
    const x = (horizontal ? sy : sx) - RAIL;
    const y = (horizontal ? FIELD_HEIGHT - sx : sy) - RAIL;
    const cue = cueBall(state);
    if (Math.hypot(x - cue.x, y - cue.y) < BALL_RADIUS * 1.5) return;
    angleRef.current = Math.atan2(y - cue.y, x - cue.x);
  }, []);

  const tableHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.target instanceof Element && event.target.closest("button")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      primeAudio();
      aimPointerRef.current = event.pointerId;
      aimAt(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (aimPointerRef.current === event.pointerId) aimAt(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (aimPointerRef.current !== event.pointerId) return;
      aimPointerRef.current = null;
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (aimPointerRef.current === event.pointerId) aimPointerRef.current = null;
    },
  };

  // 強さのバー: 押して右へ引くほど強い。離すと打つ。左端まで戻して離すとやめる
  const powerAt = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setPower(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)));
    },
    [setPower],
  );

  const powerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (pausedRef.current || stateRef.current!.phase !== "aim") return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      primeAudio();
      powerPointerRef.current = event.pointerId;
      // 押した位置がそのまま強さになる（バーの見た目どおり）
      powerAt(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (powerPointerRef.current === event.pointerId) powerAt(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (powerPointerRef.current !== event.pointerId) return;
      primeAudio();
      release();
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (powerPointerRef.current !== event.pointerId) return;
      powerPointerRef.current = null;
      setPower(0);
    },
  };

  // 画面の微調整ボタン（押している間ゆっくり回る）
  const turn = useCallback((direction: -1 | 0 | 1) => {
    turnRef.current.buttons = direction;
  }, []);

  return { hud, power, horizontal, tableHandlers, powerHandlers, turn };
}
