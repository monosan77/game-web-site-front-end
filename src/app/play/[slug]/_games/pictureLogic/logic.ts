import {
  BASE_POINTS,
  MAX_TIME_POINTS,
  MISTAKE_PENALTY_SECONDS,
  RECENT_LIMIT,
  type SizeInfo,
} from "@/app/play/[slug]/_games/pictureLogic/constants";
import type { Picture } from "@/app/play/[slug]/_games/pictureLogic/pictures";

// マスの状態。0: まだ / 1: 塗った / 2: ×印 / 3: 塗り間違えた（×印と同じ扱い。赤く残す）
export const EMPTY = 0;
export const FILLED = 1;
export const CROSS = 2;
export const WRONG = 3;
export type Mark = typeof EMPTY | typeof FILLED | typeof CROSS | typeof WRONG;
export type Tool = "fill" | "cross";

export type Puzzle = {
  size: number;
  name: string;
  // マスごとの完成したときの色の文字。塗らないマスは "."
  cells: string[];
  rowHints: number[][];
  colHints: number[][];
};

// 1列ぶんの、続けて塗るマスの数。1つも塗らない列は [0]
export function hintsOf(line: boolean[]): number[] {
  const hints: number[] = [];
  let run = 0;
  for (const filled of [...line, false]) {
    if (filled) run += 1;
    else if (run > 0) {
      hints.push(run);
      run = 0;
    }
  }
  return hints.length > 0 ? hints : [0];
}

export function rowCells(size: number, row: number): number[] {
  return Array.from({ length: size }, (_, i) => row * size + i);
}

export function colCells(size: number, col: number): number[] {
  return Array.from({ length: size }, (_, i) => i * size + col);
}

export function createPuzzle(picture: Picture, flipped: boolean): Puzzle {
  const size = picture.rows.length;
  const cells = picture.rows.flatMap((row) => (flipped ? [...row].reverse() : [...row]));
  const hints = (indexes: number[]) => hintsOf(indexes.map((i) => cells[i] !== "."));
  const lines = Array.from({ length: size }, (_, i) => i);
  return {
    size,
    name: picture.name,
    cells,
    rowHints: lines.map((row) => hints(rowCells(size, row))),
    colHints: lines.map((col) => hints(colCells(size, col))),
  };
}

// 最近出た絵（recent。新しいものが後ろ）を避けて選び、選んだ番号と新しい recent を返す
export function pickPicture(count: number, recent: number[], random: () => number = Math.random) {
  const known = recent.filter((index) => index >= 0 && index < count);
  const seen = known.slice(Math.max(0, known.length - Math.min(RECENT_LIMIT, count - 1)));
  const choices = Array.from({ length: count }, (_, i) => i).filter((i) => !seen.includes(i));
  const index = choices[Math.floor(random() * choices.length)];
  return { index, recent: [...seen, index].slice(-RECENT_LIMIT) };
}

// その列の塗るマスを、全部塗り終えているか
export function isLineDone(puzzle: Puzzle, marks: Mark[], line: number[]): boolean {
  return line.every((i) => puzzle.cells[i] === "." || marks[i] === FILLED);
}

// 塗り終えた列の、残りのマスに×を付ける
function crossDoneLines(puzzle: Puzzle, marks: Mark[], lines: number[][]): Mark[] {
  const next = [...marks];
  for (const line of lines) {
    if (!isLineDone(puzzle, next, line)) continue;
    for (const i of line) if (next[i] === EMPTY) next[i] = CROSS;
  }
  return next;
}

// はじめの盤。1つも塗らない列には、最初から×を付けておく
export function createMarks(puzzle: Puzzle): Mark[] {
  const lines = Array.from({ length: puzzle.size }, (_, i) => [
    rowCells(puzzle.size, i),
    colCells(puzzle.size, i),
  ]).flat();
  return crossDoneLines(puzzle, new Array<Mark>(puzzle.size ** 2).fill(EMPTY), lines);
}

export type PaintResult = { marks: Mark[]; wrong: boolean; lineDone: boolean };

// 1マス塗る。まだ何もないマスだけ塗れる（×印を付けたマスは、塗り間違えないように守る）。何も起きなければ null
export function paint(puzzle: Puzzle, marks: Mark[], cell: number): PaintResult | null {
  if (marks[cell] !== EMPTY) return null;
  const next = [...marks];
  if (puzzle.cells[cell] === ".") {
    next[cell] = WRONG;
    return { marks: next, wrong: true, lineDone: false };
  }
  next[cell] = FILLED;
  const lines = [rowCells(puzzle.size, Math.floor(cell / puzzle.size)), colCells(puzzle.size, cell % puzzle.size)];
  return {
    marks: crossDoneLines(puzzle, next, lines),
    wrong: false,
    lineDone: lines.some((line) => isLineDone(puzzle, next, line)),
  };
}

// ×印を付ける・消す。塗ったマスと塗り間違えたマスは変えない。何も起きなければ null
export function setCross(marks: Mark[], cell: number, on: boolean): Mark[] | null {
  if (marks[cell] !== (on ? EMPTY : CROSS)) return null;
  const next = [...marks];
  next[cell] = on ? CROSS : EMPTY;
  return next;
}

export function isSolved(puzzle: Puzzle, marks: Mark[]): boolean {
  return puzzle.cells.every((color, i) => color === "." || marks[i] === FILLED);
}

// 点 = 大きさの点 ＋ タイムの点。タイムには間違いの足し分を含める
export function scoreFor(info: SizeInfo, playSeconds: number, mistakes: number) {
  const seconds = playSeconds + mistakes * MISTAKE_PENALTY_SECONDS;
  const base = info.rank * BASE_POINTS;
  const time = Math.round(MAX_TIME_POINTS * Math.max(0, 1 - seconds / info.targetSeconds));
  return { seconds, base, time, total: base + time };
}
