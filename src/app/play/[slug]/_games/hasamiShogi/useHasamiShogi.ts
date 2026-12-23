import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CAPTURE_SHOW_MS,
  CPU_MIN_THINK_MS,
  MOVE_LIMIT,
  RESULT_SHOW_MS,
  WIN_CAPTURES,
} from "@/app/play/[slug]/_games/hasamiShogi/constants";
import {
  allMoves,
  chooseMove,
  countPieces,
  destinations,
  initialBoard,
  play,
  winPoints,
  type Board,
  type Move,
  type Side,
} from "@/app/play/[slug]/_games/hasamiShogi/logic";
import { playCapture, playLose, playPick, playPlace, playWin } from "@/app/play/[slug]/_games/hasamiShogi/sounds";

// ready: 始める前 / player: あなたの番 / cpu: コンピューターの番 / won・draw: 1局の結果 / over: 負けて終わり
export type ShogiPhase = "ready" | "player" | "cpu" | "won" | "draw" | "over";

export type ShogiState = {
  phase: ShogiPhase;
  board: Board;
  level: number;
  wins: number;
  score: number;
  // 取った枚数（1: あなた / 2: コンピューター）
  taken: { 1: number; 2: number };
  moves: number;
  playerMoves: number;
  selected: number | null;
  lastMove: Move | null;
  // 今取られて消えていくマス
  vanishing: number[];
  // 1局の結果の点
  gained: number;
  // 負けの理由
  reason: "captured" | "limit" | "stuck" | null;
  round: number;
};

const newMatch = (level: number, wins: number, score: number, round: number): ShogiState => ({
  phase: "player",
  board: initialBoard(),
  level,
  wins,
  score,
  taken: { 1: 0, 2: 0 },
  moves: 0,
  playerMoves: 0,
  selected: null,
  lastMove: null,
  vanishing: [],
  gained: 0,
  reason: null,
  round,
});

export function useHasamiShogi({ onScoreChange, onGameOver }: GameProps) {
  const [state, setState] = useState<ShogiState>(() => ({ ...newMatch(1, 0, 0, 0), phase: "ready" }));
  const stateRef = useRef(state);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = useCallback((callback: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(callback, ms));
  }, []);

  const update = useCallback((patch: Partial<ShogiState>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    setState(stateRef.current);
  }, []);

  // 1局が終わったか調べる。終わったら結果に進めて true
  const settle = useCallback(
    (next: Side): boolean => {
      const s = stateRef.current;
      let winner: Side | 0 | null = null;
      let reason: ShogiState["reason"] = null;
      if (s.taken[1] >= WIN_CAPTURES) winner = 1;
      else if (s.taken[2] >= WIN_CAPTURES) {
        winner = 2;
        reason = "captured";
      } else if (allMoves(s.board, next).length === 0) {
        winner = next === 1 ? 2 : 1;
        reason = "stuck";
      } else if (s.moves >= MOVE_LIMIT) {
        winner = s.taken[1] > s.taken[2] ? 1 : s.taken[2] > s.taken[1] ? 2 : 0;
        reason = "limit";
      }
      if (winner === null) return false;
      if (winner === 1) {
        const gained = winPoints(s.level, s.playerMoves, countPieces(s.board, 1));
        const score = s.score + gained;
        playWin();
        update({ phase: "won", gained, score, wins: s.wins + 1, selected: null });
        callbacksRef.current.onScoreChange(score);
        later(() => update(newMatch(s.level + 1, s.wins + 1, score, s.round + 1)), RESULT_SHOW_MS);
      } else if (winner === 0) {
        update({ phase: "draw", selected: null });
        later(() => update(newMatch(s.level, s.wins, s.score, s.round + 1)), RESULT_SHOW_MS);
      } else {
        playLose();
        update({ phase: "over", reason, selected: null });
        later(() => callbacksRef.current.onGameOver(s.score), RESULT_SHOW_MS);
      }
      return true;
    },
    [later, update],
  );

  // 指す（どちらの番でも）
  const apply = useCallback(
    (move: Move, side: Side) => {
      const s = stateRef.current;
      const result = play(s.board, move, side);
      playPlace();
      if (result.captured.length > 0) playCapture(side === 1);
      update({
        board: result.board,
        taken: { ...s.taken, [side]: s.taken[side] + result.captured.length },
        moves: s.moves + 1,
        playerMoves: s.playerMoves + (side === 1 ? 1 : 0),
        selected: null,
        lastMove: move,
        vanishing: result.captured,
      });
      return result.captured.length;
    },
    [update],
  );

  const cpuTurn = useCallback(() => {
    update({ phase: "cpu" });
    const startedAt = performance.now();
    // 画面に「考え中」を出してから考える
    later(() => {
      const s = stateRef.current;
      const move = chooseMove(s.board, 2, s.level, s.taken[2], s.taken[1]);
      const wait = Math.max(0, CPU_MIN_THINK_MS - (performance.now() - startedAt));
      later(() => {
        if (!move) {
          settle(2);
          return;
        }
        const captured = apply(move, 2);
        later(
          () => {
            update({ vanishing: [] });
            if (!settle(1)) update({ phase: "player" });
          },
          captured > 0 ? CAPTURE_SHOW_MS : 0,
        );
      }, wait);
    }, 30);
  }, [apply, later, settle, update]);

  const start = useCallback(() => {
    if (stateRef.current.phase !== "ready") return;
    primeAudio();
    update({ phase: "player" });
  }, [update]);

  // マスを押した
  const tap = useCallback(
    (cell: number) => {
      const s = stateRef.current;
      if (s.phase !== "player") return;
      if (s.board[cell] === 1) {
        playPick();
        update({ selected: s.selected === cell ? null : cell });
        return;
      }
      if (s.selected === null || !destinations(s.board, s.selected).includes(cell)) {
        if (s.selected !== null) update({ selected: null });
        return;
      }
      const captured = apply({ from: s.selected, to: cell }, 1);
      update({ phase: "cpu" });
      later(
        () => {
          update({ vanishing: [] });
          if (!settle(2)) cpuTurn();
        },
        captured > 0 ? CAPTURE_SHOW_MS : 120,
      );
    },
    [apply, cpuTurn, later, settle, update],
  );

  const targets = state.phase === "player" && state.selected !== null ? destinations(state.board, state.selected) : [];
  return { state, targets, start, tap };
}
