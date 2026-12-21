// ことばさがしのルール（React に依存しない）
import {
  CLEAR_POINTS,
  POINTS_PER_LETTER,
  STAGE_MULT_MAX,
  STAGES,
  type Direction,
} from "@/app/play/[slug]/_games/kotobaSagashi/constants";
import { FILL_LETTERS, THEMES, type Theme } from "@/app/play/[slug]/_games/kotobaSagashi/words";

export type Cell = { row: number; col: number };
export type Placed = { word: string; start: Cell; end: Cell };
export type Board = { size: number; letters: string[][]; theme: string; words: Placed[] };

export const stageConfig = (stage: number) => STAGES[Math.min(stage, STAGES.length) - 1];

const multiplier = (stage: number) => Math.min(stage, STAGE_MULT_MAX);
export const wordPoints = (word: string, stage: number) => [...word].length * POINTS_PER_LETTER * multiplier(stage);
export const clearPoints = (stage: number) => CLEAR_POINTS * multiplier(stage);

const pick = <T>(list: readonly T[], random: () => number) => list[Math.floor(random() * list.length)];
function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// お題は、始めに混ぜた並びの順に面ごとに変える（となりの面で同じお題は出ない）
export function themeFor(stage: number, order: number[]): Theme {
  return THEMES[order[(stage - 1) % order.length]];
}
export const themeOrder = (random: () => number = Math.random) =>
  shuffle(
    THEMES.map((_, i) => i),
    random,
  );

// 言葉を1つ置けるか試す。置けたら置いた場所を返す
function tryPlace(
  grid: (string | null)[][],
  word: string[],
  directions: Direction[],
  random: () => number,
): Placed | null {
  const size = grid.length;
  for (let attempt = 0; attempt < 200; attempt++) {
    const [dr, dc] = pick(directions, random);
    const row = Math.floor(random() * size);
    const col = Math.floor(random() * size);
    const endRow = row + dr * (word.length - 1);
    const endCol = col + dc * (word.length - 1);
    if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
    let ok = true;
    for (let i = 0; i < word.length && ok; i++) {
      const letter = grid[row + dr * i][col + dc * i];
      if (letter !== null && letter !== word[i]) ok = false;
    }
    if (!ok) continue;
    for (let i = 0; i < word.length; i++) grid[row + dr * i][col + dc * i] = word[i];
    return { word: word.join(""), start: { row, col }, end: { row: endRow, col: endCol } };
  }
  return null;
}

// 文字列をマス目の線で読む（start から end まで。まっすぐでなければ null）
export function readLine(letters: string[][], start: Cell, end: Cell): string | null {
  const dr = Math.sign(end.row - start.row);
  const dc = Math.sign(end.col - start.col);
  const rows = Math.abs(end.row - start.row);
  const cols = Math.abs(end.col - start.col);
  if (rows !== 0 && cols !== 0 && rows !== cols) return null;
  const length = Math.max(rows, cols) + 1;
  let text = "";
  for (let i = 0; i < length; i++) text += letters[start.row + dr * i][start.col + dc * i];
  return text;
}

// 面のマス目を作る
export function createBoard(stage: number, theme: Theme, random: () => number = Math.random): Board {
  const { size, words: count, directions } = stageConfig(stage);
  const candidates = theme.words.filter((word) => [...word].length <= size);
  for (let attempt = 0; attempt < 50; attempt++) {
    const chosen = shuffle(candidates, random)
      .slice(0, count)
      .sort((a, b) => [...b].length - [...a].length);
    const grid: (string | null)[][] = Array.from({ length: size }, () => Array<string | null>(size).fill(null));
    const placed: Placed[] = [];
    for (const word of chosen) {
      const result = tryPlace(grid, [...word], directions, random);
      if (!result) break;
      placed.push(result);
    }
    if (placed.length < chosen.length) continue;
    // あいたところには、お題の言葉の文字を多めにまぜる（それらしい「はずれ」が見えるように）
    const themeLetters = [...chosen.join("")];
    const letters = grid.map((row) =>
      row.map((letter) => letter ?? (random() < 0.4 ? pick(themeLetters, random) : pick([...FILL_LETTERS], random))),
    );
    // 一覧の言葉が、置いた場所より短い線や別の場所で、もう1度読めてしまうのはかまわない（どれを選んでも当たり）
    return { size, letters, theme: theme.name, words: placed };
  }
  throw new Error("ことばさがし: マス目を作れなかった");
}

// なぞった線が、まだ見つけていない言葉か（逆からなぞってもよい）。当たりならその言葉
export function findWord(board: Board, found: string[], start: Cell, end: Cell): string | null {
  const text = readLine(board.letters, start, end);
  if (!text || [...text].length < 2) return null;
  const reversed = [...text].reverse().join("");
  const hit = board.words.find(
    (placed) => !found.includes(placed.word) && (placed.word === text || placed.word === reversed),
  );
  return hit?.word ?? null;
}

// 押したところから、指のある位置までを、8方向のどれかのまっすぐな線にする
export function snapLine(start: Cell, row: number, col: number, size: number): Cell {
  const dr = row - start.row;
  const dc = col - start.col;
  if (dr === 0 && dc === 0) return start;
  const angle = Math.atan2(dr, dc);
  const step = Math.round(angle / (Math.PI / 4));
  const ur = Math.round(Math.sin((step * Math.PI) / 4));
  const uc = Math.round(Math.cos((step * Math.PI) / 4));
  // 線の向きへの長さ
  let length = Math.round(
    ur !== 0 && uc !== 0 ? (Math.abs(dr) + Math.abs(dc)) / 2 : Math.max(Math.abs(dr), Math.abs(dc)),
  );
  // マス目からはみ出さない長さまで縮める
  while (length > 0) {
    const r = start.row + ur * length;
    const c = start.col + uc * length;
    if (r >= 0 && r < size && c >= 0 && c < size) break;
    length--;
  }
  return { row: start.row + ur * length, col: start.col + uc * length };
}
