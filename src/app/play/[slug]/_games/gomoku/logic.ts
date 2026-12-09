// 五目並べのルール（React 非依存）。盤は SIZE × SIZE の配列（0: 空き / 1: 黒 / 2: 白）
import {
  BONUS_MOVES,
  BONUS_POINTS,
  SIZE,
  WIN_LENGTH,
  WIN_POINTS_PER_MATCH,
} from "@/app/play/[slug]/_games/gomoku/constants";

export type Color = 1 | 2;
export type Cell = 0 | Color;
export type Board = Cell[];

export const BLACK: Color = 1;
export const WHITE: Color = 2;

// 縦・横・斜め（右下・左下）の向き
export const DIRECTIONS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function opponentOf(color: Color): Color {
  return color === BLACK ? WHITE : BLACK;
}

export function initialBoard(): Board {
  return Array.from({ length: SIZE * SIZE }, () => 0 as Cell);
}

export function toIndex(row: number, col: number): number {
  return row * SIZE + col;
}

export function inside(row: number, col: number): boolean {
  return row >= 0 && row < SIZE && col >= 0 && col < SIZE;
}

// index に置いた color の石で、WIN_LENGTH 個以上並んだ列（なければ null）
export function winningLine(board: Board, index: number, color: Color): number[] | null {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [index];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (inside(r, c) && board[toIndex(r, c)] === color) {
        line.push(toIndex(r, c));
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= WIN_LENGTH) return line.sort((a, b) => a - b);
  }
  return null;
}

export function isFull(board: Board): boolean {
  return board.every((cell) => cell !== 0);
}

export type MoveResult = { board: Board; line: number[] | null; full: boolean };

// 石を置く。置けない（埋まっている）ときは null
export function playMove(board: Board, index: number, color: Color): MoveResult | null {
  if (board[index] !== 0) return null;
  const next = board.slice();
  next[index] = color;
  const line = winningLine(next, index, color);
  return { board: next, line, full: line === null && isFull(next) };
}

// 勝ったときの点。早く勝つ（自分の手数が少ない）ほどボーナスが多い
export function winPoints(match: number, playerMoves: number): { win: number; bonus: number } {
  return {
    win: WIN_POINTS_PER_MATCH * match,
    bonus: Math.max(0, BONUS_MOVES - playerMoves) * BONUS_POINTS,
  };
}
