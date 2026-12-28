import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  COUNTDOWN,
  GAME_OVER_DELAY_MS,
  HINT_SECONDS,
  HURRY_SECONDS,
  MISS_PENALTY_SECONDS,
  NEXT_DELAY_MS,
  TIME_LIMIT,
} from "@/app/play/[slug]/_games/oddOneOut/constants";
import { createQuestion, levelFor, pointsFor, type Question } from "@/app/play/[slug]/_games/oddOneOut/logic";
import {
  playFound,
  playHint,
  playLevelUp,
  playMiss,
  playTick,
  playTimeUp,
} from "@/app/play/[slug]/_games/oddOneOut/sounds";

// ready: 始める前 / countdown: 3・2・1 / playing: 探している / over: タイムアップ
export type OddPhase = "ready" | "countdown" | "playing" | "over";

type Run = {
  // 問題の番号。マスの要素を問題ごとに作り直すのに使う
  id: number;
  question: Question;
  // この問題でまちがえて押したマス
  missed: number[];
  // 見つけて、次の問題を待っているところ
  solved: boolean;
  // 答えのマスをゆらして教えているか
  hinting: boolean;
  found: number;
  misses: number;
  score: number;
};

// 1回の画面の更新で進める時間の上限（ms）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_MS = 100;

const newRun = (): Run => ({
  id: 0,
  question: createQuestion(1, null),
  missed: [],
  solved: false,
  hinting: false,
  found: 0,
  misses: 0,
  score: 0,
});

export function useOddOneOut({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<OddPhase>("ready");
  const phaseRef = useRef<OddPhase>("ready");
  // 最初の問題は1回だけ作る（画面の写しと、ゲームの状態の両方に使う）
  const [initial] = useState(newRun);
  const runRef = useRef<Run>(initial);
  const [view, setView] = useState<Run>(initial);
  // 残り時間・カウントの残り・この問題を探している時間・次の問題までの待ち（ms）。どれも一時停止の間は進めない
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT * 1000);
  const [countLeft, setCountLeft] = useState(COUNTDOWN * 1000);
  const timeRef = useRef(TIME_LIMIT * 1000);
  const countRef = useRef(COUNTDOWN * 1000);
  const searchRef = useRef(0);
  const nextRef = useRef(0);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた終了の知らせを止める
  const overTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (overTimerRef.current !== null) window.clearTimeout(overTimerRef.current);
    },
    [],
  );

  const changePhase = useCallback((next: OddPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const update = useCallback((changes: Partial<Run>) => {
    runRef.current = { ...runRef.current, ...changes };
    setView(runRef.current);
  }, []);

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    primeAudio();
    playTick();
    changePhase("countdown");
  }, [changePhase]);

  // 残り時間を減らす。なくなったら終わる
  const spend = useCallback(
    (ms: number) => {
      const before = Math.ceil(timeRef.current / 1000);
      timeRef.current = Math.max(0, timeRef.current - ms);
      const after = Math.ceil(timeRef.current / 1000);
      setTimeLeft(timeRef.current);
      if (after === before) return;
      if (after > 0) {
        if (after <= HURRY_SECONDS) playTick(after === 1);
        return;
      }
      playTimeUp();
      changePhase("over");
      const { score } = runRef.current;
      overTimerRef.current = window.setTimeout(() => callbacksRef.current.onGameOver(score), GAME_OVER_DELAY_MS);
    },
    [changePhase],
  );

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
        countRef.current = Math.max(0, countRef.current - dt);
        const after = Math.ceil(countRef.current / 1000);
        if (after !== before) playTick(after === 0);
        if (after === 0) changePhase("playing");
        setCountLeft(countRef.current);
        return;
      }
      if (phaseRef.current !== "playing") return;
      const run = runRef.current;
      if (run.solved) {
        nextRef.current -= dt;
        if (nextRef.current <= 0) {
          searchRef.current = 0;
          update({
            id: run.id + 1,
            question: createQuestion(levelFor(run.found), run.question),
            missed: [],
            solved: false,
            hinting: false,
          });
        }
      } else {
        searchRef.current += dt;
        if (!run.hinting && searchRef.current >= HINT_SECONDS * 1000) {
          playHint();
          update({ hinting: true });
        }
      }
      spend(dt);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, changePhase, spend, update]);

  const choose = useCallback(
    (cell: number) => {
      const run = runRef.current;
      if (phaseRef.current !== "playing" || pausedRef.current || run.solved || run.missed.includes(cell)) return;
      if (cell !== run.question.answer) {
        playMiss();
        update({ missed: [...run.missed, cell], misses: run.misses + 1 });
        spend(MISS_PENALTY_SECONDS * 1000);
        return;
      }
      const level = levelFor(run.found);
      const found = run.found + 1;
      const score = run.score + pointsFor(level);
      playFound(run.found);
      if (levelFor(found) > level) playLevelUp();
      nextRef.current = NEXT_DELAY_MS;
      update({ solved: true, found, score });
      callbacksRef.current.onScoreChange(score);
    },
    [spend, update],
  );

  return { phase, view, level: levelFor(view.found), timeLeft, countLeft, start, choose };
}
