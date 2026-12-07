import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useCpuTurn } from "@/app/play/[slug]/_games/useCpuTurn";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CPU_AFTER_PASS_EXTRA_MS,
  CPU_THINK_MAX_MS,
  CPU_THINK_MIN_MS,
  FLIP_STAGGER_MS,
  GAME_OVER_DELAY_MS,
  MATCH_END_DELAY_MS,
  PASS_NOTICE_MS,
} from "@/app/play/[slug]/_games/reversi/constants";
import { chooseMove } from "@/app/play/[slug]/_games/reversi/cpu";
import {
  CPU,
  PLAYER,
  distance,
  initialBoard,
  matchResult,
  nextTurn,
  playMove,
  type Board,
  type Color,
  type MatchResult,
} from "@/app/play/[slug]/_games/reversi/logic";
import { START_MATCH, opponentAt } from "@/app/play/[slug]/_games/reversi/opponents";
import { playDraw, playLose, playPass, playPlace, playWin } from "@/app/play/[slug]/_games/reversi/sounds";

// playing: 対戦中 / matchEnd: 勝ち・引き分けの表示（次の対戦へ進める） / over: 負けてゲーム終了
export type ReversiPhase = "playing" | "matchEnd" | "over";

// 直前の手。返った石の動きの遅れ（ms）を持つ。id は手ごとに変わる（石の動きをやり直すため）
export type LastMove = { id: number; index: number; color: Color; flipDelays: Map<number, number> };

const CPU_THINK_RANGE: [number, number] = [CPU_THINK_MIN_MS, CPU_THINK_MAX_MS];

export function useReversi({ onScoreChange, onGameOver }: GameProps) {
  const [match, setMatch] = useState(START_MATCH);
  const matchRef = useRef(START_MATCH);
  const [board, setBoard] = useState<Board>(initialBoard);
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;
  // 次に打つ色（対戦が終わったら null）
  const [turn, setTurn] = useState<Color | null>(PLAYER);
  const turnRef = useRef<Color | null>(PLAYER);
  // CPU の手番ごとに変わる番号（useCpuTurn に渡す）
  const [cpuTurnId, setCpuTurnId] = useState<number | null>(null);
  const [cpuExtraDelay, setCpuExtraDelay] = useState(0);
  const [phase, setPhase] = useState<ReversiPhase>("playing");
  const [lastMove, setLastMove] = useState<LastMove | null>(null);
  const moveIdRef = useRef(0);
  // パスした色（表示して消える）
  const [passed, setPassed] = useState<{ color: Color; id: number } | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const scoreRef = useRef(0);

  // 最新の props を、遅らせた処理から参照する
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    aliveRef.current = true;
    const timers = timersRef.current;
    return () => {
      aliveRef.current = false;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);
  const later = useCallback((callback: () => void, ms: number) => {
    timersRef.current.push(
      window.setTimeout(() => {
        if (aliveRef.current) callback();
      }, ms),
    );
  }, []);

  const changeTurn = useCallback((next: Color | null, extraDelay = 0) => {
    turnRef.current = next;
    setTurn(next);
    if (next === CPU) {
      setCpuExtraDelay(extraDelay);
      setCpuTurnId((id) => (id ?? 0) + 1);
    } else {
      setCpuTurnId(null);
    }
  }, []);

  const endMatch = useCallback(
    (finalBoard: Board) => {
      const res = matchResult(finalBoard, matchRef.current);
      setResult(res);
      if (res.outcome === "lose") {
        setPhase("over");
        playLose();
        later(() => callbacksRef.current.onGameOver(scoreRef.current), GAME_OVER_DELAY_MS);
        return;
      }
      scoreRef.current += res.winPoints + res.diffPoints;
      callbacksRef.current.onScoreChange(scoreRef.current);
      setPhase("matchEnd");
      if (res.outcome === "win") playWin();
      else playDraw();
    },
    [later],
  );

  const place = useCallback(
    (index: number, color: Color) => {
      const moved = playMove(boardRef.current!, index, color);
      if (!moved) return;
      boardRef.current = moved.board;
      setBoard(moved.board);
      moveIdRef.current += 1;
      const flipDelays = new Map(moved.flipped.map((i) => [i, distance(index, i) * FLIP_STAGGER_MS]));
      setLastMove({ id: moveIdRef.current, index, color, flipDelays });
      playPlace(
        moved.flipped.map((i) => distance(index, i)),
        color === CPU,
      );

      const next = nextTurn(moved.board, color);
      if (next.turn === null) {
        changeTurn(null);
        later(() => endMatch(moved.board), MATCH_END_DELAY_MS);
        return;
      }
      if (next.passed !== null) {
        const id = moveIdRef.current;
        later(() => {
          setPassed({ color: next.passed!, id });
          playPass();
        }, MATCH_END_DELAY_MS / 2);
        later(() => setPassed((current) => (current?.id === id ? null : current)), PASS_NOTICE_MS);
      }
      changeTurn(next.turn, next.passed === PLAYER ? CPU_AFTER_PASS_EXTRA_MS : 0);
    },
    [changeTurn, endMatch, later],
  );

  const think = useCallback(() => chooseMove(boardRef.current!, CPU, opponentAt(matchRef.current)), []);
  const handleCpuMove = useCallback(
    (move: number | null) => {
      if (move === null || turnRef.current !== CPU) return;
      place(move, CPU);
    },
    [place],
  );
  useCpuTurn({
    turnId: cpuTurnId,
    think,
    onMove: handleCpuMove,
    delayMs: CPU_THINK_RANGE,
    extraDelayMs: cpuExtraDelay,
  });

  const handleCell = useCallback(
    (index: number) => {
      if (turnRef.current !== PLAYER) return;
      primeAudio();
      place(index, PLAYER);
    },
    [place],
  );

  const handleNextMatch = useCallback(() => {
    primeAudio();
    const nextMatch = matchRef.current + 1;
    matchRef.current = nextMatch;
    setMatch(nextMatch);
    const fresh = initialBoard();
    boardRef.current = fresh;
    setBoard(fresh);
    setLastMove(null);
    setPassed(null);
    setResult(null);
    setPhase("playing");
    changeTurn(PLAYER);
  }, [changeTurn]);

  return { match, board, turn, phase, lastMove, passed, result, handleCell, handleNextMatch };
}
