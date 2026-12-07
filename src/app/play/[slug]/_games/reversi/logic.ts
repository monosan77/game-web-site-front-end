// リバーシのルール（React 非依存の純粋関数）
import { DIFF_POINTS, SIZE, WIN_POINTS_PER_MATCH } from "@/app/play/[slug]/_games/reversi/constants";

// 0: 空き / 1: 黒（プレイヤー） / 2: 白（CPU）
export type Cell = 0 | 1 | 2;
export type Color = 1 | 2;
export type Board = Cell[];

export const BLACK: Color = 1;
export const WHITE: Color = 2;
export const PLAYER: Color = BLACK;
export const CPU: Color = WHITE;

const DIRECTIONS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;

export function opponent(color: Color): Color {
  return color === BLACK ? WHITE : BLACK;
}

export function initialBoard(): Board {
  const board: Board = Array<Cell>(SIZE * SIZE).fill(0);
  const mid = SIZE / 2;
  board[(mid - 1) * SIZE + mid - 1] = WHITE;
  board[mid * SIZE + mid] = WHITE;
  board[(mid - 1) * SIZE + mid] = BLACK;
  board[mid * SIZE + mid - 1] = BLACK;
  return board;
}

// index に color を置いたときに返る石（置けないときは空）
export function flipsFor(board: Board, index: number, color: Color): number[] {
  if (board[index] !== 0) return [];
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const other = opponent(color);
  const flips: number[] = [];
  for (const [dr, dc] of DIRECTIONS) {
    const line: number[] = [];
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === other) {
      line.push(r * SIZE + c);
      r += dr;
      c += dc;
    }
    if (line.length > 0 && r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === color) {
      flips.push(...line);
    }
  }
  return flips;
}

export function canPlace(board: Board, index: number, color: Color): boolean {
  return flipsFor(board, index, color).length > 0;
}

export function legalMoves(board: Board, color: Color): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0 && canPlace(board, i, color)) moves.push(i);
  }
  return moves;
}

// 石を置いた新しい盤面と、返った石。置けない場所なら null
export function playMove(board: Board, index: number, color: Color): { board: Board; flipped: number[] } | null {
  const flipped = flipsFor(board, index, color);
  if (flipped.length === 0) return null;
  const next = board.slice();
  next[index] = color;
  for (const i of flipped) next[i] = color;
  return { board: next, flipped };
}

export function countStones(board: Board): { black: number; white: number; empty: number } {
  let black = 0;
  let white = 0;
  for (const cell of board) {
    if (cell === BLACK) black++;
    else if (cell === WHITE) white++;
  }
  return { black, white, empty: board.length - black - white };
}

// color が打ち終えたあと、次に打つのは誰か。
// turn: 次に打つ色（どちらも置けなければ null） / passed: 置ける場所がなくパスになった色
export function nextTurn(board: Board, justMoved: Color): { turn: Color | null; passed: Color | null } {
  const other = opponent(justMoved);
  if (legalMoves(board, other).length > 0) return { turn: other, passed: null };
  if (legalMoves(board, justMoved).length > 0) return { turn: justMoved, passed: other };
  return { turn: null, passed: null };
}

export type Outcome = "win" | "draw" | "lose";

export type MatchResult = {
  outcome: Outcome;
  player: number;
  cpu: number;
  // 勝ち点（1000 × 何戦目か）と、石の差の点
  winPoints: number;
  diffPoints: number;
};

// 対戦が終わった盤面の勝ち負けと点数（match は何戦目か。1 始まり）
export function matchResult(board: Board, match: number): MatchResult {
  const { black, white } = countStones(board);
  const player = PLAYER === BLACK ? black : white;
  const cpu = PLAYER === BLACK ? white : black;
  const outcome: Outcome = player > cpu ? "win" : player < cpu ? "lose" : "draw";
  return {
    outcome,
    player,
    cpu,
    winPoints: outcome === "win" ? WIN_POINTS_PER_MATCH * match : 0,
    diffPoints: outcome === "win" ? (player - cpu) * DIFF_POINTS : 0,
  };
}

// 置いた石から返った石までの距離（マス）。返る動きの遅れに使う
export function distance(from: number, to: number): number {
  return Math.max(Math.abs(Math.floor(from / SIZE) - Math.floor(to / SIZE)), Math.abs((from % SIZE) - (to % SIZE)));
}
