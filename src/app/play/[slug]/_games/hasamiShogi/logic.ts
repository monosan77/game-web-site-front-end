// はさみ将棋のルールとコンピューター（React に依存しない）
import {
  FAST_MOVES,
  FAST_POINTS,
  LEVELS,
  PIECE_POINTS,
  SIZE,
  STAGE_MULT_MAX,
  WIN_CAPTURES,
  WIN_POINTS,
} from "@/app/play/[slug]/_games/hasamiShogi/constants";

// マスの中身: 0 = なし / 1 = あなた（歩・手前） / 2 = コンピューター（と・奥）
export type Side = 1 | 2;
export type Board = Int8Array;
export type Move = { from: number; to: number };

export const other = (side: Side): Side => (side === 1 ? 2 : 1);
const DIRS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
] as const;
const CORNERS = [0, SIZE - 1, SIZE * (SIZE - 1), SIZE * SIZE - 1];

export function initialBoard(): Board {
  const board = new Int8Array(SIZE * SIZE);
  for (let c = 0; c < SIZE; c++) {
    board[c] = 2;
    board[(SIZE - 1) * SIZE + c] = 1;
  }
  return board;
}

// 駒1つの動けるマス
export function destinations(board: Board, from: number): number[] {
  const row = Math.floor(from / SIZE);
  const col = from % SIZE;
  const result: number[] = [];
  for (const [dr, dc] of DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === 0) {
      result.push(r * SIZE + c);
      r += dr;
      c += dc;
    }
  }
  return result;
}

export function allMoves(board: Board, side: Side): Move[] {
  const moves: Move[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== side) continue;
    for (const to of destinations(board, i)) moves.push({ from: i, to });
  }
  return moves;
}

// 動かした駒ではさんで取れる駒（動かしたあとの盤で調べる）
export function capturesAfter(board: Board, to: number, side: Side): number[] {
  const enemy = other(side);
  const row = Math.floor(to / SIZE);
  const col = to % SIZE;
  const taken: number[] = [];
  for (const [dr, dc] of DIRS) {
    const line: number[] = [];
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === enemy) {
      line.push(r * SIZE + c);
      r += dr;
      c += dc;
    }
    if (line.length > 0 && r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === side)
      taken.push(...line);
  }
  // 隅の駒は、となりの2マスをふさがれたら取られる（動かした駒がそのどちらか）
  for (const corner of CORNERS) {
    if (board[corner] !== enemy) continue;
    const cr = Math.floor(corner / SIZE);
    const cc = corner % SIZE;
    const a = cr * SIZE + (cc === 0 ? 1 : SIZE - 2);
    const b = (cr === 0 ? 1 : SIZE - 2) * SIZE + cc;
    if ((a === to || b === to) && board[a] === side && board[b] === side && !taken.includes(corner)) taken.push(corner);
  }
  return taken;
}

// 指した結果の盤と取った駒
export function play(board: Board, move: Move, side: Side): { board: Board; captured: number[] } {
  const next = board.slice() as Board;
  next[move.to] = side;
  next[move.from] = 0;
  const captured = capturesAfter(next, move.to, side);
  for (const i of captured) next[i] = 0;
  return { board: next, captured };
}

export const countPieces = (board: Board, side: Side) => board.reduce((n, v) => n + (v === side ? 1 : 0), 0);

// 1勝の点
export function winPoints(level: number, moves: number, remaining: number): number {
  return (
    Math.min(level, STAGE_MULT_MAX) *
    (WIN_POINTS + Math.max(0, FAST_MOVES - moves) * FAST_POINTS + remaining * PIECE_POINTS)
  );
}

export const levelConfig = (level: number) => LEVELS[Math.min(level, LEVELS.length) - 1];

// --- コンピューター ---

const WIN_SCORE = 100000;

// 盤の良さ（side から見て）。取った枚数の差が中心。駒が前に出すぎず、まとまっているほど少し良い
function evaluate(board: Board, side: Side, taken: number, lost: number): number {
  let score = (taken - lost) * 1000;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) continue;
    const row = Math.floor(i / SIZE);
    const col = i % SIZE;
    // 端の列は取られにくい・真ん中は動きやすい（ごく小さく）
    const centre = 4 - Math.abs(col - 4);
    const value = centre * 2 + (row === 0 || row === SIZE - 1 ? 3 : 0);
    score += board[i] === side ? value : -value;
  }
  return score;
}

// 取れる手を先に読む（枝を早く切るため）
function ordered(board: Board, side: Side): { move: Move; board: Board; captured: number }[] {
  return allMoves(board, side)
    .map((move) => {
      const result = play(board, move, side);
      return { move, board: result.board, captured: result.captured.length };
    })
    .sort((a, b) => b.captured - a.captured);
}

function search(
  board: Board,
  side: Side,
  me: Side,
  depth: number,
  alpha: number,
  beta: number,
  taken: number,
  lost: number,
): number {
  if (taken >= WIN_CAPTURES) return WIN_SCORE + depth;
  if (lost >= WIN_CAPTURES) return -WIN_SCORE - depth;
  if (depth === 0) return evaluate(board, me, taken, lost);
  const children = ordered(board, side);
  if (children.length === 0) return side === me ? -WIN_SCORE : WIN_SCORE;
  if (side === me) {
    let best = -Infinity;
    for (const child of children) {
      best = Math.max(best, search(child.board, other(side), me, depth - 1, alpha, beta, taken + child.captured, lost));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const child of children) {
    best = Math.min(best, search(child.board, other(side), me, depth - 1, alpha, beta, taken, lost + child.captured));
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

// コンピューターの手。taken / lost はこれまでに取った・取られた枚数
export function chooseMove(
  board: Board,
  side: Side,
  level: number,
  taken: number,
  lost: number,
  random: () => number = Math.random,
): Move | null {
  const moves = allMoves(board, side);
  if (moves.length === 0) return null;
  const { depth, blunder, noise } = levelConfig(level);
  if (random() < blunder) return moves[Math.floor(random() * moves.length)];
  let best: Move | null = null;
  let bestScore = -Infinity;
  for (const child of ordered(board, side)) {
    const score =
      search(child.board, other(side), side, depth - 1, -Infinity, Infinity, taken + child.captured, lost) +
      (random() - 0.5) * 2 * noise +
      random() * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = child.move;
    }
  }
  return best;
}
