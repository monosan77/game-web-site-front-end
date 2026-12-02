import { useCallback, useEffect, useRef, useState } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  GAME_OVER_DELAY_MS,
  STAGE_CLEAR_DELAY_MS,
  WARNING_SECONDS,
} from "@/app/play/[slug]/_games/oneStroke/constants";
import {
  clearPoints,
  generatePuzzle,
  isComplete,
  moveTo,
  pressAt,
  timeBonus,
  type Puzzle,
} from "@/app/play/[slug]/_games/oneStroke/logic";
import { playBack, playClear, playStep, playTimeUp, playWarning } from "@/app/play/[slug]/_games/oneStroke/sounds";
import { START_STAGE, stageAt } from "@/app/play/[slug]/_games/oneStroke/stages";

// ready: 最初のステージでなぞり始める前 / playing: プレイ中 / cleared: クリアの演出中 / over: 時間切れ
export type StrokePhase = "ready" | "playing" | "cleared" | "over";
export type ClearResult = { clear: number; time: number };

const TIMER_TICK_MS = 100;

const DIRECTION_STEPS: Record<Direction, { row: number; col: number }> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

export function useOneStroke({ onScoreChange, onGameOver, paused }: GameProps) {
  const [stage, setStage] = useState(START_STAGE);
  const stageRef = useRef(START_STAGE);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => generatePuzzle(stageAt(START_STAGE)));
  const puzzleRef = useRef<Puzzle | null>(null);
  if (puzzleRef.current === null) puzzleRef.current = puzzle;
  // 線が通ったマス（スタートから順に）
  const [path, setPath] = useState<number[]>(() => [puzzle.start]);
  const pathRef = useRef<number[] | null>(null);
  if (pathRef.current === null) pathRef.current = path;

  const [phase, setPhase] = useState<StrokePhase>("ready");
  const phaseRef = useRef<StrokePhase>("ready");

  // ステージの経過時間（ms）。一時停止中とクリアの演出中は進めない
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  // 残り時間の警告音を最後に鳴らした秒
  const warnedRef = useRef<number | null>(null);
  const scoreRef = useRef(0);
  const [clearResult, setClearResult] = useState<ClearResult | null>(null);

  // 最新の props を、タイマーや遅らせた処理から参照する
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

  const changePhase = useCallback((next: StrokePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changePath = useCallback((next: number[]) => {
    pathRef.current = next;
    setPath(next);
  }, []);

  const limitMs = useCallback(() => stageAt(stageRef.current).timeLimit * 1000, []);

  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      elapsedRef.current = Math.min(elapsedRef.current + delta, limitMs());
      setElapsed(elapsedRef.current);

      const remaining = limitMs() - elapsedRef.current;
      if (remaining <= 0) {
        changePhase("over");
        playTimeUp();
        window.setTimeout(() => {
          if (aliveRef.current) callbacksRef.current.onGameOver(scoreRef.current);
        }, GAME_OVER_DELAY_MS);
        return;
      }
      const seconds = Math.ceil(remaining / 1000);
      if (seconds <= WARNING_SECONDS && warnedRef.current !== seconds) {
        warnedRef.current = seconds;
        playWarning();
      }
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [changePhase, limitMs]);

  const clearStage = useCallback(() => {
    changePhase("cleared");
    const result = {
      clear: clearPoints(puzzleRef.current!),
      time: timeBonus(limitMs() - elapsedRef.current),
    };
    setClearResult(result);
    scoreRef.current += result.clear + result.time;
    callbacksRef.current.onScoreChange(scoreRef.current);
    playClear();
    window.setTimeout(() => {
      if (!aliveRef.current) return;
      const next = stageRef.current + 1;
      stageRef.current = next;
      setStage(next);
      const nextPuzzle = generatePuzzle(stageAt(next));
      puzzleRef.current = nextPuzzle;
      setPuzzle(nextPuzzle);
      changePath([nextPuzzle.start]);
      elapsedRef.current = 0;
      setElapsed(0);
      warnedRef.current = null;
      setClearResult(null);
      // 2面目からは、盤面が出たらすぐに時間が進む（なぞる前に考え込めないように）
      changePhase("playing");
    }, STAGE_CLEAR_DELAY_MS);
  }, [changePath, changePhase, limitMs]);

  const applyPath = useCallback(
    (next: number[]) => {
      const prev = pathRef.current!;
      if (next.length === prev.length && next.every((cell, i) => cell === prev[i])) return;
      changePath(next);
      if (next.length > prev.length) {
        playStep(next.length / puzzleRef.current!.openCount);
      } else {
        playBack();
      }
      if (isComplete(puzzleRef.current!, next)) {
        clearStage();
      }
    },
    [changePath, clearStage],
  );

  const canPlay = () => !pausedRef.current && (phaseRef.current === "ready" || phaseRef.current === "playing");

  // なぞり始めたマス。続けてなぞれるなら true
  const handleStart = useCallback(
    (cell: GridCell): boolean => {
      if (!canPlay()) return false;
      const current = puzzleRef.current!;
      const next = pressAt(current, pathRef.current!, cell.row * current.cols + cell.col);
      if (!next) return false;
      primeAudio();
      if (phaseRef.current === "ready") changePhase("playing");
      applyPath(next);
      return true;
    },
    [applyPath, changePhase],
  );

  const handleEnter = useCallback(
    (cell: GridCell) => {
      if (pausedRef.current || phaseRef.current !== "playing") return;
      const current = puzzleRef.current!;
      const next = moveTo(current, pathRef.current!, cell.row * current.cols + cell.col);
      if (next) applyPath(next);
    },
    [applyPath],
  );

  // スマホでは指を離したときでないと音を鳴らせるようにならない
  const handleEnd = useCallback(() => primeAudio(), []);

  // キーボード: 線の先から1マス進める（来た向きなら戻る）
  const handleDirection = useCallback(
    (direction: Direction) => {
      if (!canPlay()) return;
      const current = puzzleRef.current!;
      const end = pathRef.current![pathRef.current!.length - 1];
      const row = Math.floor(end / current.cols) + DIRECTION_STEPS[direction].row;
      const col = (end % current.cols) + DIRECTION_STEPS[direction].col;
      if (row < 0 || col < 0 || row >= current.rows || col >= current.cols) return;
      const next = moveTo(current, pathRef.current!, row * current.cols + col);
      if (!next) return;
      primeAudio();
      if (phaseRef.current === "ready") changePhase("playing");
      applyPath(next);
    },
    [applyPath, changePhase],
  );

  return {
    stage,
    puzzle,
    path,
    phase,
    remainingMs: stageAt(stage).timeLimit * 1000 - elapsed,
    timeLimitMs: stageAt(stage).timeLimit * 1000,
    clearResult,
    handleStart,
    handleEnter,
    handleEnd,
    handleDirection,
  };
}
