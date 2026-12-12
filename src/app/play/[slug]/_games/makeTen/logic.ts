// 10をつくるのルール（React 非依存）。盤面は ROWS × COLS（縦長の向き）を1列に並べた配列で、0 は消えたマス
import { COLS, POINTS_PER_CELL, ROWS, TARGET, TIME_BONUS_PER_SECOND } from "@/app/play/[slug]/_games/makeTen/constants";
import type { GridRect } from "@/app/play/[slug]/_games/useGridRect";

export type Board = number[];

export const CELL_COUNT = ROWS * COLS;
export const indexOf = (row: number, col: number) => row * COLS + col;

// 1〜9 をランダムに並べる。全部消せる可能性を残すため、合計を TARGET の倍数にそろえる
export function createBoard(random: () => number = Math.random): Board {
  const board = Array.from({ length: CELL_COUNT }, () => 1 + Math.floor(random() * 9));
  let excess = board.reduce((sum, value) => sum + value, 0) % TARGET;
  // 合計の端数を、ランダムなマスから減らしていく（1 より小さくはしない）
  while (excess > 0) {
    const index = Math.floor(random() * CELL_COUNT);
    const take = Math.min(excess, board[index] - 1);
    board[index] -= take;
    excess -= take;
  }
  return board;
}

export function cellsIn(rect: GridRect): number[] {
  const cells: number[] = [];
  for (let row = rect.top; row <= rect.bottom; row++) {
    for (let col = rect.left; col <= rect.right; col++) cells.push(indexOf(row, col));
  }
  return cells;
}

export const sumOf = (board: Board, rect: GridRect) => cellsIn(rect).reduce((sum, cell) => sum + board[cell], 0);

// 合計が TARGET なら数字を消した盤面と消した数を返す（そうでなければ null）
export function clearRect(board: Board, rect: GridRect): { board: Board; cleared: number[] } | null {
  if (sumOf(board, rect) !== TARGET) return null;
  const cleared = cellsIn(rect).filter((cell) => board[cell] > 0);
  const next = board.slice();
  for (const cell of cleared) next[cell] = 0;
  return { board: next, cleared };
}

export const remainingCells = (board: Board) => board.filter((value) => value > 0).length;

// まだ消せる四角があるか（なければ、時間が残っていても終わり）
export function findMove(board: Board): GridRect | null {
  // 左上からの累積和で、どの四角の合計もすぐ求める
  const W = COLS + 1;
  const prefix = new Array<number>((ROWS + 1) * W).fill(0);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      prefix[(row + 1) * W + col + 1] =
        board[indexOf(row, col)] + prefix[row * W + col + 1] + prefix[(row + 1) * W + col] - prefix[row * W + col];
    }
  }
  for (let top = 0; top < ROWS; top++) {
    for (let bottom = top; bottom < ROWS; bottom++) {
      for (let left = 0; left < COLS; left++) {
        for (let right = left; right < COLS; right++) {
          const sum =
            prefix[(bottom + 1) * W + right + 1] -
            prefix[top * W + right + 1] -
            prefix[(bottom + 1) * W + left] +
            prefix[top * W + left];
          if (sum === TARGET) return { top, left, bottom, right };
          // 右へ広げると合計は増えるだけなので、超えたらやめる
          if (sum > TARGET) break;
        }
      }
    }
  }
  return null;
}

// 全部消したときのボーナス
export const timeBonus = (secondsLeft: number) => secondsLeft * TIME_BONUS_PER_SECOND;
export const pointsFor = (cleared: number) => cleared * POINTS_PER_CELL;
