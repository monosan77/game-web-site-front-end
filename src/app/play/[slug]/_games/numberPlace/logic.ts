// ナンプレのルール（React に依存しない）。マスは 0〜80 の番号で、左上から右へ数える
import {
  LEVEL_POINTS,
  MAX_TIME_POINTS,
  MISTAKE_PENALTY_SECONDS,
  levelInfo,
} from "@/app/play/[slug]/_games/numberPlace/constants";
import { PUZZLES } from "@/app/play/[slug]/_games/numberPlace/puzzles";

export type Level = 1 | 2 | 3 | 4 | 5;
export type Random = () => number;

export type Puzzle = {
  // はじめから入っている数字（空きは 0）
  givens: number[];
  // 答え
  solution: number[];
};

export type Board = {
  // 入っている数字（空きは 0。はじめからの数字も含む）
  values: number[];
  // メモ（候補）。数字 d は 1 << (d - 1) のビット
  memos: number[];
};

export const SIZE = 9;
export const CELLS = SIZE * SIZE;

export const rowOf = (cell: number) => Math.floor(cell / SIZE);
export const colOf = (cell: number) => cell % SIZE;
export const boxOf = (cell: number) => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);
export const sees = (a: number, b: number) =>
  a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));
export const memoBit = (digit: number) => 1 << (digit - 1);

// 同じ行・列・ブロックのマス（自分は含まない）
const PEERS: number[][] = Array.from({ length: CELLS }, (_, cell) =>
  Array.from({ length: CELLS }, (_, other) => other).filter((other) => sees(cell, other)),
);
export const peersOf = (cell: number) => PEERS[cell];

export function parsePuzzle(text: string): number[] {
  return [...text].map((ch) => (ch === "." ? 0 : Number(ch)));
}

function shuffled<T>(list: T[], random: Random): T[] {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// 0〜8 の並べ替え。3つずつの組（帯）を入れ替え、組の中も入れ替える（ブロックの形が崩れない）
function bandOrder(random: Random): number[] {
  return shuffled([0, 1, 2], random).flatMap((band) => shuffled([0, 1, 2], random).map((i) => band * 3 + i));
}

// 数字の入れ替え・行や列の入れ替え・転置をかける。答えの数と難しさ（必要な手筋）は変わらない
export function transform(values: number[], random: Random): number[] {
  const digits = [0, ...shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random)];
  const rows = bandOrder(random);
  const cols = bandOrder(random);
  const transpose = random() < 0.5;
  return Array.from({ length: CELLS }, (_, cell) => {
    let row = rows[rowOf(cell)];
    let col = cols[colOf(cell)];
    if (transpose) [row, col] = [col, row];
    return digits[values[row * SIZE + col]];
  });
}

// 答えを探す（盤面は手筋だけで解けるものなので、いちばん候補の少ないマスから試せばすぐ終わる）
export function solve(givens: number[]): number[] | null {
  const values = givens.slice();
  const candidates = (cell: number) => {
    let mask = 0x1ff;
    for (const peer of PEERS[cell]) if (values[peer]) mask &= ~memoBit(values[peer]);
    return mask;
  };
  const search = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let cell = 0; cell < CELLS; cell++) {
      if (values[cell]) continue;
      const mask = candidates(cell);
      const count = popcount(mask);
      if (count < bestCount) {
        best = cell;
        bestMask = mask;
        bestCount = count;
        if (count <= 1) break;
      }
    }
    if (best < 0) return true;
    for (let digit = 1; digit <= SIZE; digit++) {
      if (!(bestMask & memoBit(digit))) continue;
      values[best] = digit;
      if (search()) return true;
    }
    values[best] = 0;
    return false;
  };
  return search() ? values : null;
}

function popcount(mask: number): number {
  let count = 0;
  for (let m = mask; m; m &= m - 1) count++;
  return count;
}

export function createPuzzle(level: Level, random: Random = Math.random): Puzzle {
  const list = PUZZLES[level];
  const givens = transform(parsePuzzle(list[Math.floor(random() * list.length)]), random);
  return { givens, solution: solve(givens)! };
}

export function createBoard(puzzle: Puzzle): Board {
  return { values: puzzle.givens.slice(), memos: Array(CELLS).fill(0) };
}

export const isGiven = (puzzle: Puzzle, cell: number) => puzzle.givens[cell] !== 0;
export const isWrong = (puzzle: Puzzle, board: Board, cell: number) =>
  board.values[cell] !== 0 && board.values[cell] !== puzzle.solution[cell];

export type EnterResult = { board: Board; wrong: boolean } | null;

// 数字を入れる。同じ数字がもう入っているとき・はじめからの数字のマスは何もしない（null）
// 正しい数字なら、同じ行・列・ブロックのメモからその数字を消す
export function enterDigit(puzzle: Puzzle, board: Board, cell: number, digit: number): EnterResult {
  if (isGiven(puzzle, cell) || board.values[cell] === digit) return null;
  const values = board.values.slice();
  values[cell] = digit;
  const memos = board.memos.slice();
  memos[cell] = 0;
  const wrong = puzzle.solution[cell] !== digit;
  if (!wrong) for (const peer of PEERS[cell]) memos[peer] &= ~memoBit(digit);
  return { board: { values, memos }, wrong };
}

// メモの数字を付け外しする。数字の入っているマスには書けない
export function toggleMemo(puzzle: Puzzle, board: Board, cell: number, digit: number): Board | null {
  if (isGiven(puzzle, cell) || board.values[cell] !== 0) return null;
  const memos = board.memos.slice();
  memos[cell] ^= memoBit(digit);
  return { values: board.values, memos };
}

// 入れた数字かメモを消す
export function erase(puzzle: Puzzle, board: Board, cell: number): Board | null {
  if (isGiven(puzzle, cell) || (board.values[cell] === 0 && board.memos[cell] === 0)) return null;
  const values = board.values.slice();
  const memos = board.memos.slice();
  values[cell] = 0;
  memos[cell] = 0;
  return { values, memos };
}

export const isSolved = (puzzle: Puzzle, board: Board) => board.values.every((v, i) => v === puzzle.solution[i]);

// 正しく入っている数字の個数（数字ボタンに残りの数を出すのに使う）
export function placedCounts(puzzle: Puzzle, board: Board): number[] {
  const counts = Array(SIZE + 1).fill(0);
  board.values.forEach((v, i) => {
    if (v && v === puzzle.solution[i]) counts[v]++;
  });
  return counts;
}

// 数字を入れたことで、正しく埋まりきった行・列・ブロックのマス（演出に使う）
export function completedUnitsAt(puzzle: Puzzle, board: Board, cell: number): number[] {
  const units = [
    Array.from({ length: SIZE }, (_, i) => rowOf(cell) * SIZE + i),
    Array.from({ length: SIZE }, (_, i) => i * SIZE + colOf(cell)),
    Array.from({ length: SIZE }, (_, i) => {
      const box = boxOf(cell);
      return (Math.floor(box / 3) * 3 + Math.floor(i / 3)) * SIZE + (box % 3) * 3 + (i % 3);
    }),
  ];
  const done = units.filter((unit) => unit.every((c) => board.values[c] === puzzle.solution[c]));
  return [...new Set(done.flat())];
}

// かかった秒数（間違いの足し分を含む）
export const totalSeconds = (elapsedSeconds: number, mistakes: number) =>
  elapsedSeconds + mistakes * MISTAKE_PENALTY_SECONDS;

// 点 = ★ × 10,000 ＋ タイムの点（目安の秒数で 0、0秒で 9,999）
export function scoreFor(level: Level, seconds: number) {
  const ratio = Math.max(0, 1 - seconds / levelInfo(level).targetSeconds);
  const timePoints = Math.round(MAX_TIME_POINTS * ratio);
  const levelPoints = level * LEVEL_POINTS;
  return { levelPoints, timePoints, total: levelPoints + timePoints };
}
