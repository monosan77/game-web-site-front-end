import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_TIME,
  GAME_OVER_DELAY_MS,
  HURRY_SECONDS,
  NEXT_STAGE_MS,
  START_TIME,
  TIME_MAX,
  WORD_TIME,
} from "@/app/play/[slug]/_games/kotobaSagashi/constants";
import {
  clearPoints,
  createBoard,
  findWord,
  themeFor,
  themeOrder,
  wordPoints,
  type Board,
  type Cell,
} from "@/app/play/[slug]/_games/kotobaSagashi/logic";
import { playClear, playFound, playMiss, playTick, playTimeUp } from "@/app/play/[slug]/_games/kotobaSagashi/sounds";

// ready: 始める前 / playing: 探している / clear: 面をクリア（時間は止まる） / over: 時間切れ
export type SagashiPhase = "ready" | "playing" | "clear" | "over";
export type Feedback = { id: number; type: "found" | "miss"; word: string; points: number; start: Cell; end: Cell };

// 1回の画面の更新で進める時間の上限（ms）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_MS = 100;

type Game = { stage: number; order: number[]; board: Board; found: string[]; score: number; wordsFound: number };

const newGame = (): Game => {
  const order = themeOrder();
  return { stage: 1, order, board: createBoard(1, themeFor(1, order)), found: [], score: 0, wordsFound: 0 };
};

export function useKotobaSagashi({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<SagashiPhase>("ready");
  const phaseRef = useRef<SagashiPhase>("ready");
  const [initial] = useState(newGame);
  const gameRef = useRef<Game>(initial);
  const [view, setView] = useState<Game>(() => ({ ...initial }));
  const [timeLeft, setTimeLeft] = useState(START_TIME * 1000);
  const timeRef = useRef(START_TIME * 1000);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // 時間が増えたときの表示（「+5秒」）
  const [bonus, setBonus] = useState<{ id: number; seconds: number } | null>(null);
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

  const changePhase = useCallback((next: SagashiPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const sync = useCallback(() => setView({ ...gameRef.current }), []);

  const addTime = useCallback((seconds: number) => {
    timeRef.current = Math.min(TIME_MAX * 1000, timeRef.current + seconds * 1000);
    setTimeLeft(timeRef.current);
    setBonus({ id: ++idRef.current, seconds });
  }, []);

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    primeAudio();
    playTick(true);
    changePhase("playing");
  }, [changePhase]);

  // 持ち時間。一時停止の間とクリアの間は進めない
  useEffect(() => {
    if (phase !== "playing") return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(MAX_FRAME_MS, now - last);
      last = now;
      if (pausedRef.current || phaseRef.current !== "playing") return;
      const before = Math.ceil(timeRef.current / 1000);
      timeRef.current -= dt;
      const after = Math.ceil(timeRef.current / 1000);
      if (after !== before && after > 0 && after <= HURRY_SECONDS) playTick(after === 1);
      if (timeRef.current <= 0) {
        timeRef.current = 0;
        playTimeUp();
        changePhase("over");
        const score = gameRef.current.score;
        later(() => callbacksRef.current.onGameOver(score), GAME_OVER_DELAY_MS);
      }
      setTimeLeft(timeRef.current);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, changePhase, later]);

  // なぞり終えた線を確かめる
  const select = useCallback(
    (from: Cell, to: Cell) => {
      const game = gameRef.current;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      if (from.row === to.row && from.col === to.col) return;
      const word = findWord(game.board, game.found, from, to);
      if (!word) {
        playMiss();
        setFeedback({ id: ++idRef.current, type: "miss", word: "", points: 0, start: from, end: to });
        return;
      }
      const points = wordPoints(word, game.stage);
      game.found = [...game.found, word];
      game.wordsFound += 1;
      game.score += points;
      setFeedback({ id: ++idRef.current, type: "found", word, points, start: from, end: to });
      if (game.found.length < game.board.words.length) {
        playFound();
        addTime(WORD_TIME);
        callbacksRef.current.onScoreChange(game.score);
        sync();
        return;
      }
      // 面をクリア
      game.score += clearPoints(game.stage);
      callbacksRef.current.onScoreChange(game.score);
      playClear();
      addTime(WORD_TIME + CLEAR_TIME);
      changePhase("clear");
      sync();
      later(() => {
        const next = gameRef.current;
        next.stage += 1;
        next.board = createBoard(next.stage, themeFor(next.stage, next.order));
        next.found = [];
        setFeedback(null);
        sync();
        changePhase("playing");
      }, NEXT_STAGE_MS);
    },
    [addTime, changePhase, later, sync],
  );

  return { phase, view, timeLeft, feedback, bonus, start, select };
}
