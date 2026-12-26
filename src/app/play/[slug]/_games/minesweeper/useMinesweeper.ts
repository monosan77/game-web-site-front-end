import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  GAME_OVER_DELAY_MS,
  REVEAL_STAGGER_MAX_MS,
  REVEAL_STAGGER_MS,
  STAGE_CLEAR_DELAY_MS,
} from "@/app/play/[slug]/_games/minesweeper/constants";
import {
  canChord,
  chordCell,
  clearBonus,
  createBoard,
  flagAllMines,
  generateMines,
  isCleared,
  openCell,
  openScore,
  safeCellCount,
  timeBonus,
  toggleFlag,
  type Board,
  type RevealResult,
} from "@/app/play/[slug]/_games/minesweeper/logic";
import { playClear, playExplode, playFlag, playOpen } from "@/app/play/[slug]/_games/minesweeper/sounds";
import { START_STAGE, stageAt } from "@/app/play/[slug]/_games/minesweeper/stages";

// ready: ステージの最初のマスを開ける前 / playing: プレイ中 / cleared: クリアの演出中 / over: 地雷を踏んだ
export type MinePhase = "ready" | "playing" | "cleared" | "over";
// タップしたときの操作。スマホでは画面のボタンで切り替える
export type TapMode = "open" | "flag";
export type ClearResult = { clear: number; time: number };

const TIMER_TICK_MS = 100;

function newBoard(stage: number): Board {
  const def = stageAt(stage);
  return createBoard(def.rows, def.cols, def.mines);
}

export function useMinesweeper({ onScoreChange, onGameOver, paused }: GameProps) {
  const [stage, setStage] = useState(START_STAGE);
  const stageRef = useRef(START_STAGE);
  const [board, setBoard] = useState<Board>(() => newBoard(START_STAGE));
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;

  const [phase, setPhase] = useState<MinePhase>("ready");
  const phaseRef = useRef<MinePhase>("ready");
  const [mode, setMode] = useState<TapMode>("open");

  // ステージの経過時間（ms）。最初のマスを開けてから、一時停止中以外に進める
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const scoreRef = useRef(0);

  // 演出: 連鎖して開くマスの遅れ（index → ms）、踏んだ地雷、クリアしたときのボーナス
  const [revealDelays, setRevealDelays] = useState<Record<number, number>>({});
  const [exploded, setExploded] = useState<number | null>(null);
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

  const changePhase = useCallback((next: MinePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changeBoard = useCallback((next: Board) => {
    boardRef.current = next;
    setBoard(next);
  }, []);

  const addScore = useCallback((points: number) => {
    if (points <= 0) return;
    scoreRef.current += points;
    callbacksRef.current.onScoreChange(scoreRef.current);
  }, []);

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

  const clearStage = useCallback(
    (cleared: Board) => {
      changePhase("cleared");
      playClear();
      changeBoard(flagAllMines(cleared));
      const result = {
        clear: clearBonus(stageRef.current),
        time: timeBonus(safeCellCount(cleared), elapsedRef.current),
      };
      setClearResult(result);
      addScore(result.clear + result.time);
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        const next = stageRef.current + 1;
        stageRef.current = next;
        setStage(next);
        changeBoard(newBoard(next));
        elapsedRef.current = 0;
        setElapsed(0);
        setRevealDelays({});
        setClearResult(null);
        changePhase("ready");
      }, STAGE_CLEAR_DELAY_MS);
    },
    [addScore, changeBoard, changePhase],
  );

  const applyReveal = useCallback(
    ({ board: next, opened, exploded: hit }: RevealResult) => {
      changeBoard(next);
      if (opened.length > 0) {
        setRevealDelays(
          Object.fromEntries(
            opened.map((o) => [o.index, Math.min(REVEAL_STAGGER_MAX_MS, o.depth * REVEAL_STAGGER_MS)]),
          ),
        );
      }
      addScore(openScore(opened.length));
      if (hit === null && opened.length > 0) {
        playOpen(Math.max(...opened.map((o) => o.depth)), Math.max(...opened.map((o) => next.cells[o.index].adjacent)));
      }
      if (hit !== null) {
        playExplode();
        changePhase("over");
        setExploded(hit);
        window.setTimeout(() => {
          if (aliveRef.current) callbacksRef.current.onGameOver(scoreRef.current);
        }, GAME_OVER_DELAY_MS);
      } else if (isCleared(next)) {
        clearStage(next);
      }
    },
    [addScore, changeBoard, changePhase, clearStage],
  );

  const act = useCallback(
    (cell: GridCell, action: TapMode) => {
      const current = phaseRef.current;
      if (pausedRef.current || current === "cleared" || current === "over") return;
      primeAudio();
      let target = boardRef.current!;
      const index = cell.row * target.cols + cell.col;

      // 開いた数字のマスは、どちらの操作でも「まとめて開ける」
      if (canChord(target, index)) {
        applyReveal(chordCell(target, index));
        return;
      }
      if (action === "flag") {
        // 地雷を置く前（ステージの最初の1マス目より前）は旗を立てない
        if (!target.generated || target.cells[index].status === "open") return;
        changeBoard(toggleFlag(target, index));
        playFlag(target.cells[index].status === "hidden");
        return;
      }
      if (target.cells[index].status !== "hidden") return;
      if (!target.generated) {
        target = generateMines(target, index).board;
        changePhase("playing");
      }
      applyReveal(openCell(target, index));
    },
    [applyReveal, changeBoard, changePhase],
  );

  const handleTap = useCallback((cell: GridCell) => act(cell, mode), [act, mode]);
  // 長押しは、今のモードと逆の操作
  const handleLongPress = useCallback(
    (cell: GridCell) => {
      navigator.vibrate?.(15);
      act(cell, mode === "open" ? "flag" : "open");
    },
    [act, mode],
  );
  const handleSecondaryTap = useCallback((cell: GridCell) => act(cell, "flag"), [act]);

  return {
    stage,
    board,
    phase,
    mode,
    setMode,
    elapsed,
    revealDelays,
    exploded,
    clearResult,
    handleTap,
    handleLongPress,
    handleSecondaryTap,
  };
}
