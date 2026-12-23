import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CAPTURE_SHOW_MS,
  CPU_MIN_THINK_MS,
  LEVELS,
  MOVE_LIMIT,
  RESULT_SHOW_MS,
  WIN_CAPTURES,
} from "@/app/play/[slug]/_games/hasamiShogi/constants";
import {
  allMoves,
  chooseMove,
  destinations,
  initialBoard,
  play,
  type Board,
  type Move,
  type Side,
} from "@/app/play/[slug]/_games/hasamiShogi/logic";
import { playCapture, playLose, playPick, playPlace, playWin } from "@/app/play/[slug]/_games/hasamiShogi/sounds";

// ready: レベルを選ぶ / player: あなたの番 / cpu: コンピューターの番 / won・draw・lost: 結果
export type ShogiPhase = "ready" | "player" | "cpu" | "won" | "draw" | "lost";

export type ShogiState = {
  phase: ShogiPhase;
  board: Board;
  level: number;
  // 取った枚数（1: あなた / 2: コンピューター）
  taken: { 1: number; 2: number };
  moves: number;
  selected: number | null;
  lastMove: Move | null;
  // 今取られて消えていくマス
  vanishing: number[];
  // 決着の理由
  reason: "captured" | "limit" | "stuck" | null;
};

export function useHasamiShogi({ onScoreChange, onGameOver }: GameProps, level: number) {
  const [state, setState] = useState<ShogiState>(() => ({
    phase: "ready",
    board: initialBoard(),
    level,
    taken: { 1: 0, 2: 0 },
    moves: 0,
    selected: null,
    lastMove: null,
    vanishing: [],
    reason: null,
  }));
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

  // 決着したか調べる。決着したら結果を出して true
  const settle = useCallback(
    (next: Side): boolean => {
      const s = stateRef.current;
      let winner: Side | 0 | null = null;
      let reason: ShogiState["reason"] = "captured";
      if (s.taken[1] >= WIN_CAPTURES) winner = 1;
      else if (s.taken[2] >= WIN_CAPTURES) winner = 2;
      else if (allMoves(s.board, next).length === 0) {
        winner = next === 1 ? 2 : 1;
        reason = "stuck";
      } else if (s.moves >= MOVE_LIMIT) {
        winner = s.taken[1] > s.taken[2] ? 1 : s.taken[2] > s.taken[1] ? 2 : 0;
        reason = "limit";
      }
      if (winner === null) return false;
      const score = winner === 1 ? LEVELS[s.level - 1].points : 0;
      if (winner === 1) {
        playWin();
        callbacksRef.current.onScoreChange(score);
      } else if (winner === 2) playLose();
      update({ phase: winner === 1 ? "won" : winner === 2 ? "lost" : "draw", reason, selected: null });
      later(() => callbacksRef.current.onGameOver(score), RESULT_SHOW_MS);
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

  // 選んだレベルで始める
  const start = useCallback(
    (chosen: number) => {
      if (stateRef.current.phase !== "ready") return;
      primeAudio();
      update({ phase: "player", level: chosen });
    },
    [update],
  );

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
