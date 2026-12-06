import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { type Card, rankOf } from "@/app/play/[slug]/_games/playingCards";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  AUTO_COMPLETE_STEP_MS,
  GAME_OVER_DELAY_MS,
  STAGE_CLEAR_DELAY_MS,
  TIME_LIMIT_SECONDS,
  WARNING_SECONDS,
} from "@/app/play/[slug]/_games/solitaire/constants";
import {
  type Board,
  type MoveResult,
  type Source,
  type Target,
  allRevealed,
  autoCompleteStep,
  autoTarget,
  clearBonus,
  createDeal,
  draw,
  isCleared,
  movingCards,
  moveCards,
  timeBonus,
} from "@/app/play/[slug]/_games/solitaire/logic";
import {
  playClear,
  playDraw,
  playFlip,
  playFoundation,
  playGameOver,
  playMiss,
  playPlace,
  playRecycle,
  playUndo,
  playWarning,
} from "@/app/play/[slug]/_games/solitaire/sounds";

// ready: 最初の配りで動かす前 / playing: プレイ中 / auto: 組札へ自動で片付け中 / cleared: クリアの演出中 / over: 終了
export type SolitairePhase = "ready" | "playing" | "auto" | "cleared" | "over";
export type ClearResult = { clear: number; time: number };
// 終わった理由（時間切れ・自分で終了）
export type OverReason = "time" | "giveUp";

const TIMER_TICK_MS = 100;
const LIMIT_MS = TIME_LIMIT_SECONDS * 1000;

export function useSolitaire({ onScoreChange, onGameOver, paused }: GameProps) {
  const [stage, setStage] = useState(1);
  const [board, setBoard] = useState<Board>(() => createDeal());
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;
  // 戻すための、この配りのこれまでの盤面
  const historyRef = useRef<Board[]>([]);
  const [historyLength, setHistoryLength] = useState(0);
  // 直前に動いたカード（重なりの上に出して、ほかの山の下をくぐらないようにする）
  const [moved, setMoved] = useState<Card[]>([]);

  const [phase, setPhase] = useState<SolitairePhase>("ready");
  const phaseRef = useRef<SolitairePhase>("ready");
  const [overReason, setOverReason] = useState<OverReason | null>(null);

  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const warnedRef = useRef<number | null>(null);
  // これまでの配りで確定した点（クリアのボーナスを含む）
  const baseScoreRef = useRef(0);
  const [clearResult, setClearResult] = useState<ClearResult | null>(null);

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

  const changePhase = useCallback((next: SolitairePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const total = useCallback(() => baseScoreRef.current + boardRef.current!.points, []);

  const changeBoard = useCallback(
    (next: Board) => {
      const changed = next.points !== boardRef.current!.points;
      boardRef.current = next;
      setBoard(next);
      if (changed) callbacksRef.current.onScoreChange(total());
    },
    [total],
  );

  const pushHistory = useCallback((prev: Board) => {
    historyRef.current = [...historyRef.current, prev];
    setHistoryLength(historyRef.current.length);
  }, []);

  const resetHistory = useCallback(() => {
    historyRef.current = [];
    setHistoryLength(0);
  }, []);

  const endGame = useCallback(
    (reason: OverReason) => {
      changePhase("over");
      setOverReason(reason);
      playGameOver();
      window.setTimeout(() => {
        if (aliveRef.current) callbacksRef.current.onGameOver(total());
      }, GAME_OVER_DELAY_MS);
    },
    [changePhase, total],
  );

  // 制限時間
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      elapsedRef.current = Math.min(elapsedRef.current + delta, LIMIT_MS);
      setElapsed(elapsedRef.current);
      const remaining = LIMIT_MS - elapsedRef.current;
      if (remaining <= 0) {
        endGame("time");
        return;
      }
      const seconds = Math.ceil(remaining / 1000);
      if (seconds <= WARNING_SECONDS && warnedRef.current !== seconds) {
        warnedRef.current = seconds;
        playWarning();
      }
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [endGame]);

  const clearStage = useCallback(() => {
    changePhase("cleared");
    const result = { clear: clearBonus(), time: timeBonus(LIMIT_MS - elapsedRef.current) };
    setClearResult(result);
    baseScoreRef.current += result.clear + result.time;
    callbacksRef.current.onScoreChange(total());
    playClear();
    window.setTimeout(() => {
      if (!aliveRef.current) return;
      // この配りの点を確定して、次の配りへ
      baseScoreRef.current += boardRef.current!.points;
      const next = createDeal();
      boardRef.current = next;
      setBoard(next);
      resetHistory();
      setMoved([]);
      setStage((prev) => prev + 1);
      elapsedRef.current = 0;
      setElapsed(0);
      warnedRef.current = null;
      setClearResult(null);
      // 2回目の配りからは、配ったらすぐに時間が進む
      changePhase("playing");
    }, STAGE_CLEAR_DELAY_MS);
  }, [changePhase, resetHistory, total]);

  // 裏のカードがなくなったら、残りを1枚ずつ組札へ片付ける（その間は時間を止める）
  const runAutoComplete = useCallback(() => {
    changePhase("auto");
    const step = () => {
      if (!aliveRef.current || phaseRef.current !== "auto") return;
      if (!pausedRef.current) {
        const result = autoCompleteStep(boardRef.current!);
        if (result) {
          changeBoard(result.board);
          setMoved(result.founded === null ? [] : [result.founded]);
          if (result.founded !== null) playFoundation(rankOf(result.founded));
        }
        if (!result || isCleared(boardRef.current!)) {
          clearStage();
          return;
        }
      }
      window.setTimeout(step, AUTO_COMPLETE_STEP_MS);
    };
    window.setTimeout(step, AUTO_COMPLETE_STEP_MS * 2);
  }, [changeBoard, changePhase, clearStage]);

  const canAct = () => !pausedRef.current && (phaseRef.current === "ready" || phaseRef.current === "playing");

  const begin = useCallback(() => {
    primeAudio();
    if (phaseRef.current === "ready") changePhase("playing");
  }, [changePhase]);

  const applyMove = useCallback(
    (result: MoveResult, cards: Card[]) => {
      pushHistory(boardRef.current!);
      changeBoard(result.board);
      setMoved(cards);
      if (result.founded !== null) {
        playFoundation(rankOf(result.founded));
      } else {
        playPlace();
      }
      if (result.flipped !== null) playFlip();
      if (isCleared(result.board)) {
        clearStage();
      } else if (allRevealed(result.board)) {
        runAutoComplete();
      }
    },
    [changeBoard, clearStage, pushHistory, runAutoComplete],
  );

  // 動かせたら true
  const move = useCallback(
    (source: Source, target: Target): boolean => {
      if (!canAct()) return false;
      const current = boardRef.current!;
      const result = moveCards(current, source, target);
      if (!result) return false;
      begin();
      applyMove(result, movingCards(current, source));
      return true;
    },
    [applyMove, begin],
  );

  // タップ: 置ける場所へ自動で動かす
  const tap = useCallback(
    (source: Source) => {
      if (!canAct()) return;
      const target = autoTarget(boardRef.current!, source);
      if (!target || !move(source, target)) {
        primeAudio();
        playMiss();
      }
    },
    [move],
  );

  const drawCard = useCallback(() => {
    if (!canAct()) return;
    const result = draw(boardRef.current!);
    if (!result) return;
    begin();
    pushHistory(boardRef.current!);
    changeBoard(result.board);
    setMoved(result.recycled ? [] : [result.board.waste[result.board.waste.length - 1]]);
    if (result.recycled) {
      playRecycle();
    } else {
      playDraw();
    }
  }, [begin, changeBoard, pushHistory]);

  const undo = useCallback(() => {
    if (!canAct() || historyRef.current.length === 0) return;
    primeAudio();
    const prev = historyRef.current[historyRef.current.length - 1];
    historyRef.current = historyRef.current.slice(0, -1);
    setHistoryLength(historyRef.current.length);
    changeBoard(prev);
    setMoved([]);
    playUndo();
  }, [changeBoard]);

  const giveUp = useCallback(() => {
    if (!canAct()) return;
    endGame("giveUp");
  }, [endGame]);

  return {
    stage,
    board,
    phase,
    overReason,
    moved,
    canUndo: historyLength > 0,
    remainingMs: LIMIT_MS - elapsed,
    timeLimitMs: LIMIT_MS,
    clearResult,
    move,
    tap,
    drawCard,
    undo,
    giveUp,
  };
}
