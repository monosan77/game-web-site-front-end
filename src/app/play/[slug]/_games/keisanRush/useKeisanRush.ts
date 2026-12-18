import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  COUNTDOWN,
  GAME_OVER_DELAY_MS,
  HURRY_SECONDS,
  NEXT_DELAY_MS,
  TIME_LIMIT,
  WRONG_PAUSE_MS,
} from "@/app/play/[slug]/_games/keisanRush/constants";
import {
  check,
  createProblem,
  levelFor,
  multiplierFor,
  pointsFor,
  type Problem,
} from "@/app/play/[slug]/_games/keisanRush/logic";
import {
  playCorrect,
  playKey,
  playLevelUp,
  playTick,
  playTimeUp,
  playWrong,
} from "@/app/play/[slug]/_games/keisanRush/sounds";

// ready: 始める前 / countdown: 3・2・1 / playing: 解いている / over: タイムアップ
export type RushPhase = "ready" | "countdown" | "playing" | "over";
export type Feedback = { id: number; type: "correct" | "wrong"; points: number; answer: number };
export type RushResult = { correct: number; wrong: number; maxCombo: number; level: number };

// 1回の画面の更新で進める時間の上限（ms）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_MS = 100;
// 入力できる桁数（答えはいちばん大きくても3桁）
const MAX_DIGITS = 3;

type Run = {
  problem: Problem;
  input: string;
  correct: number;
  wrong: number;
  combo: number;
  maxCombo: number;
  score: number;
  // 次の問題に進むまで入力を受け付けない（正解・不正解を見せている間）
  locked: boolean;
};

const newRun = (): Run => ({
  problem: createProblem(1, null),
  input: "",
  correct: 0,
  wrong: 0,
  combo: 0,
  maxCombo: 0,
  score: 0,
  locked: false,
});

export function useKeisanRush({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<RushPhase>("ready");
  const phaseRef = useRef<RushPhase>("ready");
  // 最初の問題は1回だけ作る（画面の写しと、ゲームの状態の両方に使う）
  const [initial] = useState(newRun);
  const runRef = useRef<Run>(initial);
  const [view, setView] = useState<Run>(() => ({ ...initial }));
  // 残り時間（ms）と、カウントの残り（ms）
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT * 1000);
  const [countLeft, setCountLeft] = useState(COUNTDOWN * 1000);
  const timeRef = useRef(TIME_LIMIT * 1000);
  const countRef = useRef(COUNTDOWN * 1000);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [levelUp, setLevelUp] = useState<{ id: number; level: number } | null>(null);
  const [result, setResult] = useState<RushResult | null>(null);
  const idRef = useRef(0);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = useCallback((callback: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(callback, ms));
  }, []);

  const changePhase = useCallback((next: RushPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const sync = useCallback(() => setView({ ...runRef.current }), []);

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    primeAudio();
    playTick();
    changePhase("countdown");
  }, [changePhase]);

  // 時計（カウント・残り時間）。一時停止の間は進めない
  useEffect(() => {
    if (phase !== "countdown" && phase !== "playing") return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(MAX_FRAME_MS, now - last);
      last = now;
      if (pausedRef.current) return;
      if (phaseRef.current === "countdown") {
        const before = Math.ceil(countRef.current / 1000);
        countRef.current -= dt;
        const after = Math.ceil(countRef.current / 1000);
        if (countRef.current <= 0) {
          playTick(true);
          changePhase("playing");
        } else if (after !== before) {
          playTick();
        }
        setCountLeft(Math.max(0, countRef.current));
        return;
      }
      if (phaseRef.current !== "playing") return;
      const before = Math.ceil(timeRef.current / 1000);
      timeRef.current -= dt;
      const after = Math.ceil(timeRef.current / 1000);
      if (after !== before && after > 0 && after <= HURRY_SECONDS) playTick(after === 1);
      if (timeRef.current <= 0) {
        timeRef.current = 0;
        const run = runRef.current;
        run.locked = true;
        playTimeUp();
        setResult({ correct: run.correct, wrong: run.wrong, maxCombo: run.maxCombo, level: levelFor(run.correct) });
        changePhase("over");
        later(() => callbacksRef.current.onGameOver(run.score), GAME_OVER_DELAY_MS);
      }
      setTimeLeft(timeRef.current);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, changePhase, later]);

  // 次の問題へ
  const next = useCallback(() => {
    const run = runRef.current;
    if (phaseRef.current !== "playing") return;
    run.problem = createProblem(levelFor(run.correct), run.problem);
    run.input = "";
    run.locked = false;
    sync();
  }, [sync]);

  const pressDigit = useCallback(
    (digit: string) => {
      const run = runRef.current;
      if (phaseRef.current !== "playing" || pausedRef.current || run.locked) return;
      if (run.input.length >= MAX_DIGITS) return;
      // 2桁以上の答えの先頭には 0 を打てない（打っても数えない）
      if (run.input === "" && digit === "0" && run.problem.answer >= 10) return;
      run.input += digit;
      const verdict = check(run.input, run.problem.answer);
      if (verdict === null) {
        playKey();
        sync();
        return;
      }
      run.locked = true;
      if (verdict === "correct") {
        const levelBefore = levelFor(run.correct);
        const points = pointsFor(levelBefore, run.combo);
        run.score += points;
        run.correct += 1;
        run.combo += 1;
        run.maxCombo = Math.max(run.maxCombo, run.combo);
        playCorrect(run.combo);
        callbacksRef.current.onScoreChange(run.score);
        setFeedback({ id: ++idRef.current, type: "correct", points, answer: run.problem.answer });
        const levelAfter = levelFor(run.correct);
        if (levelAfter > levelBefore) {
          playLevelUp();
          setLevelUp({ id: ++idRef.current, level: levelAfter });
        }
        sync();
        later(next, NEXT_DELAY_MS);
      } else {
        run.wrong += 1;
        run.combo = 0;
        playWrong();
        setFeedback({ id: ++idRef.current, type: "wrong", points: 0, answer: run.problem.answer });
        sync();
        later(next, WRONG_PAUSE_MS);
      }
    },
    [later, next, sync],
  );

  const erase = useCallback(() => {
    const run = runRef.current;
    if (phaseRef.current !== "playing" || pausedRef.current || run.locked || run.input === "") return;
    run.input = run.input.slice(0, -1);
    playKey();
    sync();
  }, [sync]);

  return {
    phase,
    view,
    level: levelFor(view.correct),
    multiplier: multiplierFor(view.combo),
    timeLeft,
    countLeft,
    feedback,
    levelUp,
    result,
    start,
    pressDigit,
    erase,
  };
}
