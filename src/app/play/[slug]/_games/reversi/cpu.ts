// CPU の手の選び方（React 非依存）
import {
  countStones,
  flipsFor,
  legalMoves,
  opponent,
  type Board,
  type Cell,
  type Color,
} from "@/app/play/[slug]/_games/reversi/logic";
import type { Opponent } from "@/app/play/[slug]/_games/reversi/opponents";

// マスの重み。角は高く、角の隣（相手に角を取られやすい）は低い
// prettier-ignore
const WEIGHTS = [
  100, -25, 10,  5,  5, 10, -25, 100,
  -25, -50, -2, -2, -2, -2, -50, -25,
   10,  -2,  1,  1,  1,  1,  -2,  10,
    5,  -2,  1,  0,  0,  1,  -2,   5,
    5,  -2,  1,  0,  0,  1,  -2,   5,
   10,  -2,  1,  1,  1,  1,  -2,  10,
  -25, -50, -2, -2, -2, -2, -50, -25,
  100, -25, 10,  5,  5, 10, -25, 100,
];

// 角と、その隣のマス。角が埋まったら、隣のマスはもう危なくないので重みを 0 にする
const CORNERS = [
  { corner: 0, next: [1, 8, 9] },
  { corner: 7, next: [6, 14, 15] },
  { corner: 56, next: [48, 49, 57] },
  { corner: 63, next: [54, 55, 62] },
];

// 打てる場所の数1つの重み
const MOBILITY_WEIGHT = 6;
// 打ち切ったときの勝ち負けを、どんな評価よりも大きくする
const WIN_SCORE = 10000;

function positional(board: Board, color: Color): number {
  const other = opponent(color);
  let score = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === color) score += WEIGHTS[i];
    else if (board[i] === other) score -= WEIGHTS[i];
  }
  for (const { corner, next } of CORNERS) {
    if (board[corner] === 0) continue;
    for (const i of next) {
      if (board[i] === color) score -= WEIGHTS[i];
      else if (board[i] === other) score += WEIGHTS[i];
    }
  }
  return score;
}

// color から見た盤面の良さ
export function evaluate(board: Board, color: Color): number {
  const mobility = legalMoves(board, color).length - legalMoves(board, opponent(color)).length;
  return positional(board, color) + mobility * MOBILITY_WEIGHT;
}

function finalScore(board: Board, color: Color): number {
  const { black, white } = countStones(board);
  const diff = color === 1 ? black - white : white - black;
  return diff > 0 ? WIN_SCORE + diff : diff < 0 ? -WIN_SCORE + diff : 0;
}

// 盤面に石を置いて返し、元に戻す関数を返す（読みの中で盤面を作り直さないため）
function apply(board: Board, index: number, color: Color): (() => void) | null {
  const flipped = flipsFor(board, index, color);
  if (flipped.length === 0) return null;
  board[index] = color;
  for (const i of flipped) board[i] = color;
  const other: Cell = opponent(color);
  return () => {
    board[index] = 0;
    for (const i of flipped) board[i] = other;
  };
}

type SearchState = { nodes: number };

// 終盤の読み切りで、相手の打てる場所が少ない手から読む（枝刈りが効きやすい）
function orderedMoves(board: Board, color: Color, moves: number[]): number[] {
  if (moves.length < 3) return moves;
  const other = opponent(color);
  return moves
    .map((move) => {
      const undo = apply(board, move, color)!;
      const replies = legalMoves(board, other).length;
      undo();
      return { move, key: replies - WEIGHTS[move] / 100 };
    })
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.move);
}

// color の手番で、depth 手先まで読んだ評価（exact なら最後まで読み切る）
function negamax(
  board: Board,
  color: Color,
  depth: number,
  alpha: number,
  beta: number,
  exact: boolean,
  state: SearchState,
  passed = false,
): number {
  state.nodes++;
  if (!exact && depth === 0) return evaluate(board, color);
  const moves = legalMoves(board, color);
  if (moves.length === 0) {
    if (passed) return finalScore(board, color);
    return -negamax(board, opponent(color), depth, -beta, -alpha, exact, state, true);
  }
  let best = -Infinity;
  const ordered = exact && countStones(board).empty > 5 ? orderedMoves(board, color, moves) : moves;
  for (const move of ordered) {
    const undo = apply(board, move, color)!;
    const score = -negamax(board, opponent(color), depth - 1, -beta, -alpha, exact, state);
    undo();
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

// 置ける場所それぞれの評価（大きいほど CPU に良い）
export function scoreMoves(board: Board, color: Color, opp: Opponent): { move: number; score: number }[] {
  const moves = legalMoves(board, color);
  const work = board.slice();
  const exact = opp.endgame > 0 && countStones(board).empty <= opp.endgame;
  const state: SearchState = { nodes: 0 };
  return moves.map((move) => {
    if (opp.style === "greedy") {
      return { move, score: flipsFor(board, move, color).length };
    }
    const undo = apply(work, move, color)!;
    let score: number;
    if (opp.style === "corner") {
      score = positional(work, color);
    } else {
      score = -negamax(work, opponent(color), opp.depth - 1, -Infinity, Infinity, exact, state);
    }
    undo();
    return { move, score };
  });
}

// CPU の手。置ける場所がなければ null
export function chooseMove(
  board: Board,
  color: Color,
  opp: Opponent,
  random: () => number = Math.random,
): number | null {
  const moves = legalMoves(board, color);
  if (moves.length === 0) return null;
  if (opp.randomRate > 0 && random() < opp.randomRate) {
    return moves[Math.floor(random() * moves.length)];
  }
  const scored = scoreMoves(board, color, opp);
  const best = Math.max(...scored.map((entry) => entry.score));
  // 読み切りで勝ち負けが決まっているときは、差を広げる手だけから選ぶ
  const margin = Math.abs(best) >= WIN_SCORE ? 0 : opp.margin;
  const candidates = scored.filter((entry) => entry.score >= best - margin);
  return candidates[Math.floor(random() * candidates.length)].move;
}
