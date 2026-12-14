import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { COLS, GAME_OVER_DELAY_MS, MOVES } from "@/app/play/[slug]/_games/dotConnect/constants";
import {
  CELL_COUNT,
  EMPTY_TRACE,
  clearAndFall,
  clearedCells,
  createBoard,
  extendTrace,
  pointsFor,
  startTrace,
  type Board,
  type Trace,
} from "@/app/play/[slug]/_games/dotConnect/logic";
import {
  playClear,
  playEnd,
  playLink,
  playLoop,
  playShuffle,
  playUnlink,
} from "@/app/play/[slug]/_games/dotConnect/sounds";

// ready: 最初の手の前 / playing: 遊んでいる / over: 手数を使い切った
export type DotPhase = "ready" | "playing" | "over";
// 消えていくドット（key を変えて演出をやり直す）
export type Vanish = { dots: { cell: number; color: number }[]; points: number; loop: boolean; key: number };

export function useDotConnect({ onScoreChange, onGameOver }: GameProps) {
  const [board, setBoard] = useState<Board>(() => createBoard());
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;
  const nextIdRef = useRef(CELL_COUNT);

  const [trace, setTrace] = useState<Trace>(EMPTY_TRACE);
  const traceRef = useRef<Trace>(EMPTY_TRACE);
  const [phase, setPhase] = useState<DotPhase>("ready");
  const phaseRef = useRef<DotPhase>("ready");
  const [movesLeft, setMovesLeft] = useState(MOVES);
  const movesRef = useRef(MOVES);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [cleared, setCleared] = useState(0);
  // 何手目の盤面か。落ちてくる演出を、手ごとにやり直すのに使う
  const [moveKey, setMoveKey] = useState(0);
  const [vanish, setVanish] = useState<Vanish | null>(null);
  // 並べ替えたときの知らせ（key を変えて表示し直す）
  const [shuffleKey, setShuffleKey] = useState(0);

  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const changeTrace = useCallback((next: Trace) => {
    traceRef.current = next;
    setTrace(next);
  }, []);

  const changePhase = useCallback((next: DotPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // 押したマス。なぞり始めるなら true
  const handleStart = useCallback(
    (cell: GridCell): boolean => {
      if (phaseRef.current === "over") return false;
      primeAudio();
      if (phaseRef.current === "ready") changePhase("playing");
      changeTrace(startTrace(cell.row * COLS + cell.col));
      playLink(1);
      return true;
    },
    [changePhase, changeTrace],
  );

  const handleEnter = useCallback(
    (cell: GridCell) => {
      const prev = traceRef.current;
      const next = extendTrace(boardRef.current!, prev, cell.row * COLS + cell.col);
      if (!next) return;
      changeTrace(next);
      if (next.loopAt !== null) {
        playLoop();
      } else if (next.cells.length > prev.cells.length) {
        playLink(next.cells.length);
      } else {
        playUnlink();
      }
    },
    [changeTrace],
  );

  // 指を離した。2個以上つないでいれば消す
  const handleEnd = useCallback(() => {
    primeAudio();
    const current = boardRef.current!;
    const traced = traceRef.current;
    changeTrace(EMPTY_TRACE);
    const cells = clearedCells(current, traced);
    if (cells.length === 0 || phaseRef.current !== "playing") return;

    const points = pointsFor(cells.length);
    const result = clearAndFall(current, cells, nextIdRef.current);
    nextIdRef.current = result.nextId;
    boardRef.current = result.board;
    setBoard(result.board);
    setMoveKey((key) => key + 1);
    setVanish((prev) => ({
      dots: cells.map((cell) => ({ cell, color: current[cell].color })),
      points,
      loop: traced.loopAt !== null,
      key: (prev?.key ?? 0) + 1,
    }));
    setCleared((count) => count + cells.length);
    scoreRef.current += points;
    setScore(scoreRef.current);
    callbacksRef.current.onScoreChange(scoreRef.current);
    playClear(cells.length);
    if (result.shuffled) {
      setShuffleKey((key) => key + 1);
      playShuffle();
    }

    movesRef.current -= 1;
    setMovesLeft(movesRef.current);
    if (movesRef.current <= 0) {
      changePhase("over");
      playEnd();
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(scoreRef.current);
      }, GAME_OVER_DELAY_MS);
    }
  }, [changePhase, changeTrace]);

  return {
    board,
    trace,
    phase,
    movesLeft,
    score,
    cleared,
    moveKey,
    vanish,
    shuffleKey,
    handleStart,
    handleEnter,
    handleEnd,
  };
}
