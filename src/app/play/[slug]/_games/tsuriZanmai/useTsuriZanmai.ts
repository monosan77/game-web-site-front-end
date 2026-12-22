import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CATCH_SHOW,
  ESCAPE_MARGIN,
  GAME_OVER_DELAY_MS,
  HURRY_SECONDS,
  MISS_SHOW,
  SURGE_MAX,
  SURGE_MIN,
  TENSION_START,
  TIME_LIMIT,
} from "@/app/play/[slug]/_games/tsuriZanmai/constants";
import {
  isSnapped,
  pickFish,
  planWait,
  pointsFor,
  stepReel,
  type Catch,
  type Reel,
} from "@/app/play/[slug]/_games/tsuriZanmai/logic";
import {
  playBite,
  playCast,
  playCatch,
  playClick,
  playHook,
  playMiss,
  playNibble,
  playSnap,
  playTick,
  playTimeUp,
} from "@/app/play/[slug]/_games/tsuriZanmai/sounds";

// ready: 始める前 / wait: うきを見て待つ / bite: 沈んだ（合わせる） / reel: 巻いている / result: 釣れた・逃げた / over: 終わり
export type TsuriPhase = "ready" | "wait" | "bite" | "reel" | "result" | "over";
export type MissReason = "early" | "late" | "snap" | "escape";
export type TsuriResult = { type: "catch"; fish: Catch; points: number } | { type: MissReason };

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME = 0.1;
// リールの「カリカリ」の間（秒）
const CLICK_EVERY = 0.07;

type State = {
  phase: TsuriPhase;
  // 今の段階になってからの時間（秒）
  t: number;
  plan: { bite: number; nibbles: number[] };
  nibbled: number;
  // 最後にうきがちょんと動いた時刻（段階の時間。表示用）
  dipAt: number;
  fish: Catch;
  reel: Reel;
  holding: boolean;
  surge: boolean;
  surgeNext: number;
  clickAt: number;
  result: TsuriResult | null;
  score: number;
  caught: number;
  best: Catch | null;
  timeLeft: number;
  // ゲームが始まってからの時間（背景の動き用）
  clock: number;
};

const initialState = (): State => ({
  phase: "ready",
  t: 0,
  plan: { bite: 2, nibbles: [] },
  nibbled: 0,
  dipAt: -1,
  fish: pickFish(),
  reel: { tension: 0, distance: 0 },
  holding: false,
  surge: false,
  surgeNext: 0,
  clickAt: 0,
  result: null,
  score: 0,
  caught: 0,
  best: null,
  timeLeft: TIME_LIMIT,
  clock: 0,
});

export function useTsuriZanmai({ onScoreChange, onGameOver, paused }: GameProps) {
  const [view, setView] = useState<State>(initialState);
  const stateRef = useRef<State>(view);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const sync = useCallback(() => setView({ ...stateRef.current }), []);

  // しかけを投げる（次の魚を決めて待つ）
  const cast = useCallback((s: State) => {
    s.phase = "wait";
    s.t = 0;
    s.plan = planWait();
    s.nibbled = 0;
    s.dipAt = -1;
    s.fish = pickFish();
    s.result = null;
    playCast();
  }, []);

  const miss = useCallback((s: State, reason: MissReason) => {
    s.phase = "result";
    s.t = 0;
    s.result = { type: reason };
    if (reason === "snap") playSnap();
    else playMiss();
  }, []);

  const start = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== "ready") return;
    primeAudio();
    cast(s);
    sync();
  }, [cast, sync]);

  // 押した（合わせる・巻き始める）
  const press = useCallback(() => {
    const s = stateRef.current;
    if (pausedRef.current) return;
    s.holding = true;
    if (s.phase === "wait") {
      miss(s, "early");
    } else if (s.phase === "bite") {
      s.phase = "reel";
      s.t = 0;
      s.reel = { tension: TENSION_START, distance: s.fish.kind.distance };
      s.surge = false;
      s.surgeNext = 0.8;
      playHook();
    }
    sync();
  }, [miss, sync]);

  const release = useCallback(() => {
    stateRef.current.holding = false;
  }, []);

  // ゲームの時計
  const phase = view.phase;
  const running = phase !== "ready" && phase !== "over";
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(MAX_FRAME, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (pausedRef.current || s.phase === "over" || s.phase === "ready") return;
      s.clock += dt;
      s.t += dt;

      // 残り時間
      const before = Math.ceil(s.timeLeft);
      s.timeLeft = Math.max(0, s.timeLeft - dt);
      const after = Math.ceil(s.timeLeft);
      if (after !== before && after > 0 && after <= HURRY_SECONDS) playTick(after === 1);
      if (s.timeLeft <= 0) {
        s.phase = "over";
        s.holding = false;
        playTimeUp();
        const score = s.score;
        timersRef.current.push(window.setTimeout(() => callbacksRef.current.onGameOver(score), GAME_OVER_DELAY_MS));
        sync();
        return;
      }

      if (s.phase === "wait") {
        if (s.nibbled < s.plan.nibbles.length && s.t >= s.plan.nibbles[s.nibbled]) {
          s.nibbled += 1;
          s.dipAt = s.t;
          playNibble();
        }
        if (s.t >= s.plan.bite) {
          s.phase = "bite";
          s.t = 0;
          playBite();
        }
      } else if (s.phase === "bite") {
        if (s.t >= s.fish.kind.biteWindow) miss(s, "late");
      } else if (s.phase === "reel") {
        if (s.t >= s.surgeNext) {
          s.surge = !s.surge && Math.random() < 0.5;
          s.surgeNext = s.t + SURGE_MIN + (SURGE_MAX - SURGE_MIN) * Math.random();
        }
        s.reel = stepReel(s.reel, s.fish.kind, s.holding, s.surge, dt);
        if (s.holding && s.t >= s.clickAt) {
          s.clickAt = s.t + CLICK_EVERY;
          playClick(s.reel.tension);
        }
        if (isSnapped(s.reel)) {
          s.reel = { ...s.reel, tension: 100 };
          miss(s, "snap");
        } else if (s.reel.distance > s.fish.kind.distance + ESCAPE_MARGIN) {
          miss(s, "escape");
        } else if (s.reel.distance <= 0) {
          const points = pointsFor(s.fish);
          s.score += points;
          s.caught += 1;
          if (!s.best || points > pointsFor(s.best)) s.best = s.fish;
          s.phase = "result";
          s.t = 0;
          s.result = { type: "catch", fish: s.fish, points };
          playCatch(s.fish.kind.points >= 180);
          callbacksRef.current.onScoreChange(s.score);
        }
      } else if (s.phase === "result") {
        const show = s.result?.type === "catch" ? CATCH_SHOW : MISS_SHOW;
        if (s.t >= show) cast(s);
      }
      sync();
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running, cast, miss, sync]);

  return { view, start, press, release };
}
