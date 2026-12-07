import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_DELAY_MS,
  DEFAULT_LEVEL,
  LEVEL_STORAGE_KEY,
  LEVELS,
} from "@/app/play/[slug]/_games/numberPlace/constants";
import {
  CELLS,
  SIZE,
  colOf,
  completedUnitsAt,
  createBoard,
  createPuzzle,
  enterDigit,
  erase,
  isSolved,
  rowOf,
  scoreFor,
  toggleMemo,
  totalSeconds,
  type Board,
  type Level,
  type Puzzle,
} from "@/app/play/[slug]/_games/numberPlace/logic";
import { playClear, playMemo, playMistake, playPlace, playUnit } from "@/app/play/[slug]/_games/numberPlace/sounds";

// select: 難しさを選ぶ / playing: 解いている / cleared: クリアの演出中
export type NumberPlacePhase = "select" | "playing" | "cleared";
export type ClearResult = ReturnType<typeof scoreFor> & { seconds: number };

const TIMER_TICK_MS = 200;
// 戻すのは直近のこの回数まで
const HISTORY_LIMIT = 200;

function readStoredLevel(): Level {
  try {
    const stored = Number(window.localStorage.getItem(LEVEL_STORAGE_KEY));
    return LEVELS.some((info) => info.level === stored) ? (stored as Level) : DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

function storeLevel(level: Level) {
  try {
    window.localStorage.setItem(LEVEL_STORAGE_KEY, String(level));
  } catch {
    // 保存できなくても遊べる
  }
}

export function useNumberPlace({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<NumberPlacePhase>("select");
  const phaseRef = useRef<NumberPlacePhase>("select");
  const [level, setLevel] = useState<Level>(readStoredLevel);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const puzzleRef = useRef<Puzzle | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const boardRef = useRef<Board | null>(null);
  const historyRef = useRef<Board[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const [memoMode, setMemoMode] = useState(false);
  const memoModeRef = useRef(false);
  const [mistakes, setMistakes] = useState(0);
  const mistakesRef = useRef(0);
  // 経過時間（ms）。一時停止中は進めない
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  // 埋まりきった行・列・ブロックを光らせる（key を変えて演出をやり直す）
  const [flash, setFlash] = useState<{ cells: number[]; key: number }>({ cells: [], key: 0 });
  // 間違えたマスを揺らす
  const [shake, setShake] = useState<{ cell: number; key: number } | null>(null);
  const [result, setResult] = useState<ClearResult | null>(null);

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

  const changePhase = useCallback((next: NumberPlacePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changeSelected = useCallback((cell: number | null) => {
    selectedRef.current = cell;
    setSelected(cell);
  }, []);

  const changeBoard = useCallback((next: Board, remember = true) => {
    if (remember && boardRef.current) {
      historyRef.current = [...historyRef.current.slice(-(HISTORY_LIMIT - 1)), boardRef.current];
      setCanUndo(true);
    }
    boardRef.current = next;
    setBoard(next);
  }, []);

  // 盤面が出たらすぐに時間を進める
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      elapsedRef.current += delta;
      setElapsed(elapsedRef.current);
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  const start = useCallback(
    (next: Level) => {
      if (phaseRef.current !== "select" || pausedRef.current) return;
      primeAudio();
      storeLevel(next);
      setLevel(next);
      const nextPuzzle = createPuzzle(next);
      puzzleRef.current = nextPuzzle;
      setPuzzle(nextPuzzle);
      changeBoard(createBoard(nextPuzzle), false);
      // 最初は真ん中のマスを選んでおく（キーボードですぐ動けるように）
      changeSelected(Math.floor(CELLS / 2));
      changePhase("playing");
    },
    [changeBoard, changePhase, changeSelected],
  );

  const clear = useCallback(
    (clearedLevel: Level) => {
      changePhase("cleared");
      // 盤面全体を見せるため、選んでいたマスの色を消す
      changeSelected(null);
      const seconds = totalSeconds(Math.floor(elapsedRef.current / 1000), mistakesRef.current);
      const score = scoreFor(clearedLevel, seconds);
      setResult({ ...score, seconds });
      callbacksRef.current.onScoreChange(score.total);
      playClear();
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(score.total);
      }, CLEAR_DELAY_MS);
    },
    [changePhase, changeSelected],
  );

  const canPlay = () => phaseRef.current === "playing" && !pausedRef.current;

  const input = useCallback(
    (digit: number) => {
      const cell = selectedRef.current;
      const current = puzzleRef.current;
      const currentBoard = boardRef.current;
      if (!canPlay() || cell === null || !current || !currentBoard) return;
      primeAudio();
      if (memoModeRef.current && currentBoard.values[cell] === 0) {
        const next = toggleMemo(current, currentBoard, cell, digit);
        if (next) {
          changeBoard(next);
          playMemo();
        }
        return;
      }
      const entered = enterDigit(current, currentBoard, cell, digit);
      if (!entered) return;
      changeBoard(entered.board);
      if (entered.wrong) {
        mistakesRef.current += 1;
        setMistakes(mistakesRef.current);
        setShake((prev) => ({ cell, key: (prev?.key ?? 0) + 1 }));
        playMistake();
        return;
      }
      if (isSolved(current, entered.board)) {
        clear(level);
        return;
      }
      const completed = completedUnitsAt(current, entered.board, cell);
      if (completed.length > 0) {
        setFlash((prev) => ({ cells: completed, key: prev.key + 1 }));
        playUnit();
      } else {
        playPlace();
      }
    },
    [changeBoard, clear, level],
  );

  const eraseSelected = useCallback(() => {
    const cell = selectedRef.current;
    if (!canPlay() || cell === null || !puzzleRef.current || !boardRef.current) return;
    const next = erase(puzzleRef.current, boardRef.current, cell);
    if (next) {
      changeBoard(next);
      playMemo();
    }
  }, [changeBoard]);

  // 1つ前の盤面に戻す（間違えた回数は戻らない）
  const undo = useCallback(() => {
    if (!canPlay() || historyRef.current.length === 0) return;
    const previous = historyRef.current[historyRef.current.length - 1];
    historyRef.current = historyRef.current.slice(0, -1);
    setCanUndo(historyRef.current.length > 0);
    changeBoard(previous, false);
    playMemo();
  }, [changeBoard]);

  const toggleMemoMode = useCallback(() => {
    if (!canPlay()) return;
    memoModeRef.current = !memoModeRef.current;
    setMemoMode(memoModeRef.current);
  }, []);

  const select = useCallback(
    (cell: number) => {
      if (!canPlay()) return;
      primeAudio();
      changeSelected(cell);
    },
    [changeSelected],
  );

  const move = useCallback(
    (rowStep: number, colStep: number) => {
      if (!canPlay()) return;
      const cell = selectedRef.current ?? 0;
      const row = (rowOf(cell) + rowStep + SIZE) % SIZE;
      const col = (colOf(cell) + colStep + SIZE) % SIZE;
      changeSelected(row * SIZE + col);
    },
    [changeSelected],
  );

  // キーボード: 数字で入れる・矢印で動く・Backspace / Delete で消す・M でメモ・Z で戻す
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey) return;
      if (event.ctrlKey) {
        if (event.key === "z" || event.key === "Z") {
          event.preventDefault();
          undo();
        }
        return;
      }
      const digit = /^Digit([1-9])$|^Numpad([1-9])$/.exec(event.code);
      if (digit) {
        event.preventDefault();
        input(Number(digit[1] ?? digit[2]));
        return;
      }
      const steps: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      if (steps[event.key]) {
        event.preventDefault();
        move(...steps[event.key]);
      } else if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
        event.preventDefault();
        eraseSelected();
      } else if (event.key === "m" || event.key === "M") {
        toggleMemoMode();
      } else if (event.key === "z" || event.key === "Z") {
        undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [eraseSelected, input, move, toggleMemoMode, undo]);

  return {
    phase,
    level,
    puzzle,
    board,
    selected,
    memoMode,
    mistakes,
    elapsed,
    flash,
    shake,
    result,
    canUndo,
    start,
    select,
    input,
    eraseSelected,
    undo,
    toggleMemoMode,
  };
}
