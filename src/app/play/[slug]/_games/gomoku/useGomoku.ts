import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useCpuTurn } from "@/app/play/[slug]/_games/useCpuTurn";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CPU_THINK_MAX_MS,
  CPU_THINK_MIN_MS,
  GAME_OVER_DELAY_MS,
  MATCH_END_DELAY_MS,
} from "@/app/play/[slug]/_games/gomoku/constants";
import { chooseMove } from "@/app/play/[slug]/_games/gomoku/cpu";
import {
  BLACK,
  WHITE,
  initialBoard,
  opponentOf,
  playMove,
  winPoints,
  type Board,
  type Color,
} from "@/app/play/[slug]/_games/gomoku/logic";
import { START_MATCH, opponentAt } from "@/app/play/[slug]/_games/gomoku/opponents";
import { playDraw, playLose, playPlace, playWin } from "@/app/play/[slug]/_games/gomoku/sounds";

// cpu: CPU と勝ち抜き（ランキングあり） / pvp: 2人で対戦（ランキングなし）
export type GomokuMode = "cpu" | "pvp";
// menu: モードを選ぶ / playing: 対戦中 / matchEnd: 1局の結果（次へ進める） / over: CPU に負けてゲーム終了
export type GomokuPhase = "menu" | "playing" | "matchEnd" | "over";

export type MatchResult = {
  // 勝った色（引き分けは null）
  winner: Color | null;
  // CPU 戦で勝ったときの点
  points: { win: number; bonus: number; moves: number } | null;
};

// CPU 戦では、あなたがいつも黒（先手）、CPU が白
export const PLAYER: Color = BLACK;
export const CPU: Color = WHITE;

const CPU_THINK_RANGE: [number, number] = [CPU_THINK_MIN_MS, CPU_THINK_MAX_MS];

export function useGomoku({ onScoreChange, onGameOver, onRankedChange }: GameProps) {
  const [mode, setMode] = useState<GomokuMode | null>(null);
  const modeRef = useRef<GomokuMode | null>(null);
  const [phase, setPhase] = useState<GomokuPhase>("menu");
  // CPU 戦では何戦目、2人対戦では何局目
  const [match, setMatch] = useState(START_MATCH);
  const matchRef = useRef(START_MATCH);
  const [board, setBoard] = useState<Board>(initialBoard);
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;
  // 次に打つ色（対局が終わったら null）
  const [turn, setTurn] = useState<Color | null>(BLACK);
  const turnRef = useRef<Color | null>(BLACK);
  const [cpuTurnId, setCpuTurnId] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<number | null>(null);
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  // 2人対戦の勝ち数（[1P, 2P]）
  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const playerMovesRef = useRef(0);
  const scoreRef = useRef(0);

  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // 2人対戦はランキングに入らない（外枠のスコア欄を隠す）
  useEffect(() => {
    onRankedChange(mode !== "pvp");
  }, [mode, onRankedChange]);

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

  const changeTurn = useCallback((next: Color | null) => {
    turnRef.current = next;
    setTurn(next);
    if (next === CPU && modeRef.current === "cpu") setCpuTurnId((id) => (id ?? 0) + 1);
    else setCpuTurnId(null);
  }, []);

  const endMatch = useCallback(
    (winner: Color | null) => {
      if (modeRef.current === "pvp") {
        setResult({ winner, points: null });
        setPhase("matchEnd");
        if (winner === null) {
          playDraw();
        } else {
          playWin();
          // 奇数局は 1P が黒、偶数局は 2P が黒
          const blackIsP1 = matchRef.current % 2 === 1;
          const p1Won = (winner === BLACK) === blackIsP1;
          setWins(([p1, p2]) => (p1Won ? [p1 + 1, p2] : [p1, p2 + 1]));
        }
        return;
      }
      if (winner === CPU) {
        setResult({ winner, points: null });
        setPhase("over");
        playLose();
        later(() => callbacksRef.current.onGameOver(scoreRef.current), GAME_OVER_DELAY_MS);
        return;
      }
      if (winner === PLAYER) {
        const points = winPoints(matchRef.current, playerMovesRef.current);
        scoreRef.current += points.win + points.bonus;
        callbacksRef.current.onScoreChange(scoreRef.current);
        setResult({ winner, points: { ...points, moves: playerMovesRef.current } });
        playWin();
      } else {
        setResult({ winner: null, points: null });
        playDraw();
      }
      setPhase("matchEnd");
    },
    [later],
  );

  const place = useCallback(
    (index: number, color: Color) => {
      const moved = playMove(boardRef.current!, index, color);
      if (!moved) return;
      boardRef.current = moved.board;
      setBoard(moved.board);
      setLastMove(index);
      if (modeRef.current === "cpu" && color === PLAYER) playerMovesRef.current += 1;
      playPlace(color === WHITE);

      if (moved.line || moved.full) {
        changeTurn(null);
        setWinLine(moved.line);
        later(() => endMatch(moved.line ? color : null), MATCH_END_DELAY_MS);
        return;
      }
      changeTurn(opponentOf(color));
    },
    [changeTurn, endMatch, later],
  );

  const think = useCallback(() => chooseMove(boardRef.current!, CPU, opponentAt(matchRef.current)), []);
  const handleCpuMove = useCallback(
    (move: number) => {
      if (turnRef.current !== CPU || modeRef.current !== "cpu") return;
      place(move, CPU);
    },
    [place],
  );
  useCpuTurn({ turnId: cpuTurnId, think, onMove: handleCpuMove, delayMs: CPU_THINK_RANGE });

  // あなた（2人対戦では手番の人）が打つ
  const handleCell = useCallback(
    (index: number) => {
      const current = turnRef.current;
      if (current === null || (modeRef.current === "cpu" && current !== PLAYER)) return;
      primeAudio();
      place(index, current);
    },
    [place],
  );

  const resetBoard = useCallback(() => {
    const fresh = initialBoard();
    boardRef.current = fresh;
    setBoard(fresh);
    setLastMove(null);
    setWinLine(null);
    setResult(null);
    playerMovesRef.current = 0;
    setPhase("playing");
    changeTurn(BLACK);
  }, [changeTurn]);

  const handleStart = useCallback(
    (next: GomokuMode) => {
      primeAudio();
      modeRef.current = next;
      setMode(next);
      const first = next === "cpu" ? START_MATCH : 1;
      matchRef.current = first;
      setMatch(first);
      resetBoard();
    },
    [resetBoard],
  );

  const handleNextMatch = useCallback(() => {
    primeAudio();
    const nextMatch = matchRef.current + 1;
    matchRef.current = nextMatch;
    setMatch(nextMatch);
    resetBoard();
  }, [resetBoard]);

  return {
    mode,
    phase,
    match,
    board,
    turn,
    lastMove,
    winLine,
    result,
    wins,
    handleStart,
    handleCell,
    handleNextMatch,
  };
}
