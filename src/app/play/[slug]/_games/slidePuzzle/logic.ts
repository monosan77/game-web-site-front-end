// スライドパズルのルール（React に依存しない）
import { MOVE_POINTS, SHUFFLE_PER_CELL, SIZES, TIME_POINTS } from "@/app/play/[slug]/_games/slidePuzzle/constants";

// board[マス] = パネルの番号（1〜n×n−1）。0 があいたマス。そろった形は 1, 2, …, n×n−1, 0
export type Board = number[];
export type Direction = "up" | "down" | "left" | "right";

export const solvedBoard = (n: number): Board => [...Array.from({ length: n * n - 1 }, (_, i) => i + 1), 0];
export const isSolved = (board: Board) => board.every((v, i) => v === (i === board.length - 1 ? 0 : i + 1));

// あいたマスに入れられるとなりのマス
function neighbours(n: number, cell: number): number[] {
  const r = Math.floor(cell / n);
  const c = cell % n;
  const out: number[] = [];
  if (r > 0) out.push(cell - n);
  if (r < n - 1) out.push(cell + n);
  if (c > 0) out.push(cell - 1);
  if (c < n - 1) out.push(cell + 1);
  return out;
}

// そろった形から、あいたマスをでたらめに動かして混ぜる（必ず解ける形になる）。すぐ戻る動きはしない
export function shuffled(n: number, random: () => number = Math.random): Board {
  for (;;) {
    const board = solvedBoard(n);
    let blank = board.length - 1;
    let previous = -1;
    for (let i = 0; i < n * n * SHUFFLE_PER_CELL; i++) {
      const options = neighbours(n, blank).filter((cell) => cell !== previous);
      const next = options[Math.floor(random() * options.length)];
      board[blank] = board[next];
      board[next] = 0;
      previous = blank;
      blank = next;
    }
    // あいたマスを右下に戻す（そろったときの形と同じ場所にしておく）
    while (blank % n < n - 1) {
      board[blank] = board[blank + 1];
      board[blank + 1] = 0;
      blank += 1;
    }
    while (blank < n * (n - 1)) {
      board[blank] = board[blank + n];
      board[blank + n] = 0;
      blank += n;
    }
    // 半分以上のパネルが元の場所にないものにする
    const misplaced = board.filter((v, i) => v !== 0 && v !== i + 1).length;
    if (misplaced >= (n * n) / 2) return board;
  }
}

// マスを押したとき: あいたマスと同じ列か行なら、間のパネルもまとめてすべらせる。動いたパネルの数を返す
export function slide(board: Board, n: number, cell: number): { board: Board; moved: number } {
  const blank = board.indexOf(0);
  if (cell === blank) return { board, moved: 0 };
  const sameRow = Math.floor(cell / n) === Math.floor(blank / n);
  const sameCol = cell % n === blank % n;
  if (!sameRow && !sameCol) return { board, moved: 0 };
  const step = sameRow ? (cell > blank ? 1 : -1) : cell > blank ? n : -n;
  const next = board.slice();
  let hole = blank;
  let moved = 0;
  while (hole !== cell) {
    next[hole] = next[hole + step];
    next[hole + step] = 0;
    hole += step;
    moved++;
  }
  return { board: next, moved };
}

// 矢印キー: その向きに、あいたマスのとなりのパネルを動かす（「上」なら、あいたマスの下のパネルが上へ）
export function slideByKey(board: Board, n: number, direction: Direction): { board: Board; moved: number } {
  const blank = board.indexOf(0);
  const r = Math.floor(blank / n);
  const c = blank % n;
  const target =
    direction === "up"
      ? r < n - 1 && blank + n
      : direction === "down"
        ? r > 0 && blank - n
        : direction === "left"
          ? c < n - 1 && blank + 1
          : c > 0 && blank - 1;
  if (target === false) return { board, moved: 0 };
  return slide(board, n, target);
}

export const sizeConfig = (size: number) => SIZES.find((item) => item.size === size) ?? SIZES[0];

// そろえたときの点（内訳つき）
export function scoreFor(size: number, seconds: number, moves: number) {
  const config = sizeConfig(size);
  const time = Math.max(0, Math.round((config.parSeconds - seconds) * TIME_POINTS));
  const move = Math.max(0, (config.parMoves - moves) * MOVE_POINTS);
  return { base: config.base, time, move, total: config.base + time + move };
}
