import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { GAME_OVER_DELAY_MS } from "@/app/play/[slug]/_games/slidePuzzle/constants";
import {
  isSolved,
  scoreFor,
  shuffled,
  slide,
  slideByKey,
  type Board,
  type Direction,
} from "@/app/play/[slug]/_games/slidePuzzle/logic";
import { playBlocked, playClear, playSlide } from "@/app/play/[slug]/_games/slidePuzzle/sounds";

// ready: 大きさを選ぶ / playing: そろえている / clear: そろった
export type SlidePhase = "ready" | "playing" | "clear";

type Result = ReturnType<typeof scoreFor>;

export function useSlidePuzzle({ onScoreChange, onGameOver, paused }: GameProps, initialSize: number) {
  const [phase, setPhase] = useState<SlidePhase>("ready");
  const [size, setSize] = useState(initialSize);
  const [board, setBoard] = useState<Board>(() => shuffled(initialSize));
  const [moves, setMoves] = useState(0);
  // かかった時間（ミリ秒）。最初に動かしたときから数える
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // 時計: 最初に動かしてから、止めていない間だけ進める
  const runningRef = useRef(false);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef(0);
  useEffect(() => {
    if (phase !== "playing" || paused) return;
    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (runningRef.current) {
        elapsedRef.current += now - lastTickRef.current;
        setElapsed(elapsedRef.current);
      }
      lastTickRef.current = now;
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, paused]);

  const timeoutRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  // 大きさを選んだ（始める前だけ）。混ぜ直した盤を見せる
  const choose = useCallback(
    (next: number) => {
      if (phase !== "ready" || next === size) return;
      setSize(next);
      setBoard(shuffled(next));
    },
    [phase, size],
  );

  const start = useCallback(() => {
    if (phase !== "ready") return;
    primeAudio();
    setPhase("playing");
  }, [phase]);

  const apply = useCallback(
    (next: { board: Board; moved: number }) => {
      if (next.moved === 0) {
        playBlocked();
        return;
      }
      if (!runningRef.current) {
        runningRef.current = true;
        lastTickRef.current = performance.now();
      }
      playSlide(next.moved);
      const total = moves + next.moved;
      setBoard(next.board);
      setMoves(total);
      if (isSolved(next.board)) {
        runningRef.current = false;
        const seconds = elapsedRef.current / 1000;
        const score = scoreFor(size, seconds, total);
        setResult(score);
        setPhase("clear");
        playClear();
        callbacksRef.current.onScoreChange(score.total);
        timeoutRef.current = window.setTimeout(() => callbacksRef.current.onGameOver(score.total), GAME_OVER_DELAY_MS);
      }
    },
    [moves, size],
  );

  const tap = useCallback(
    (cell: number) => {
      if (phase !== "playing" || paused) return;
      apply(slide(board, size, cell));
    },
    [apply, board, paused, phase, size],
  );

  const press = useCallback(
    (direction: Direction) => {
      if (phase !== "playing" || paused) return;
      apply(slideByKey(board, size, direction));
    },
    [apply, board, paused, phase, size],
  );

  return { phase, size, board, moves, elapsed, result, choose, start, tap, press };
}
