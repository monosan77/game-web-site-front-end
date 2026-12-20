import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_DELAY_MS,
  GAME_OVER_DELAY_MS,
  LIVES,
  MISS_DELAY_MS,
  READY_MS,
} from "@/app/play/[slug]/_games/oboeteTouch/constants";
import {
  createPattern,
  gridFor,
  judge,
  litFor,
  pointsFor,
  showMsFor,
} from "@/app/play/[slug]/_games/oboeteTouch/logic";
import { playClear, playHit, playMiss, playOver, playShow } from "@/app/play/[slug]/_games/oboeteTouch/sounds";

// ready: 始める前 / prepare: 「おぼえて」 / show: 光っている / input: 答える / clear: 全部当てた / miss: ミス（答えを見せる） / over: 終わり
export type TouchPhase = "ready" | "prepare" | "show" | "input" | "clear" | "miss" | "over";

export type TouchState = {
  phase: TouchPhase;
  stage: number;
  lives: number;
  score: number;
  size: number;
  pattern: number[];
  found: number[];
  // ミスしたマス
  missCell: number | null;
  // 直前にもらった点（クリアの表示用）
  gained: number;
  // いちばん多く覚えられた数
  best: number;
  // 面を始めるたびに増やす（表示のアニメーションを付け直す）
  round: number;
};

const initialState = (): TouchState => ({
  phase: "ready",
  stage: 1,
  lives: LIVES,
  score: 0,
  size: gridFor(litFor(1)),
  pattern: [],
  found: [],
  missCell: null,
  gained: 0,
  best: 0,
  round: 0,
});

export function useOboeteTouch({ onScoreChange, onGameOver }: GameProps) {
  const [state, setState] = useState<TouchState>(initialState);
  const stateRef = useRef<TouchState>(state);

  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = useCallback((callback: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(callback, ms));
  }, []);

  const update = useCallback((patch: Partial<TouchState>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    setState(stateRef.current);
  }, []);

  // 面を始める（同じ面のやり直しも、新しい並びにする）
  const beginStage = useCallback(
    (stage: number) => {
      const lit = litFor(stage);
      const size = gridFor(lit);
      update({
        phase: "prepare",
        stage,
        size,
        pattern: createPattern(size, lit),
        found: [],
        missCell: null,
        round: stateRef.current.round + 1,
      });
      later(() => {
        update({ phase: "show" });
        playShow(lit);
        later(() => update({ phase: "input" }), showMsFor(lit));
      }, READY_MS);
    },
    [later, update],
  );

  const start = useCallback(() => {
    if (stateRef.current.phase !== "ready") return;
    primeAudio();
    beginStage(1);
  }, [beginStage]);

  const touch = useCallback(
    (cell: number) => {
      const current = stateRef.current;
      if (current.phase !== "input") return;
      const verdict = judge(current.pattern, current.found, cell);
      if (verdict === "ignore") return;
      if (verdict === "hit") {
        playHit(current.found.length);
        update({ found: [...current.found, cell] });
        return;
      }
      if (verdict === "clear") {
        const lit = current.pattern.length;
        const gained = pointsFor(lit);
        const score = current.score + gained;
        playHit(current.found.length);
        playClear();
        update({ phase: "clear", found: [...current.found, cell], score, gained, best: Math.max(current.best, lit) });
        callbacksRef.current.onScoreChange(score);
        later(() => beginStage(current.stage + 1), CLEAR_DELAY_MS);
        return;
      }
      // ミス
      const lives = current.lives - 1;
      playMiss();
      if (lives <= 0) {
        update({ phase: "over", lives, missCell: cell });
        later(playOver, 400);
        later(() => callbacksRef.current.onGameOver(current.score), GAME_OVER_DELAY_MS);
        return;
      }
      update({ phase: "miss", lives, missCell: cell });
      later(() => beginStage(current.stage), MISS_DELAY_MS);
    },
    [beginStage, later, update],
  );

  return { state, lit: litFor(state.stage), start, touch };
}
