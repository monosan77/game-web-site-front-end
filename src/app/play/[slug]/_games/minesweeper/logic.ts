import {
  GENERATE_MAX_ATTEMPTS,
  SCORE_PER_CELL,
  STAGE_CLEAR_BONUS,
  TIME_BONUS_MS_PER_CELL,
  TIME_BONUS_PER_CELL,
} from "@/app/play/[slug]/_games/minesweeper/constants";

export type CellStatus = "hidden" | "open" | "flag";
export type MineCell = { mine: boolean; adjacent: number; status: CellStatus };

// マスは行ごとに並べた1次元の配列（index = row * cols + col）
export type Board = {
  rows: number;
  cols: number;
  mines: number;
  cells: MineCell[];
  // 地雷を置いたか。最初に開けたマスが決まってから置く
  generated: boolean;
};

// 開いたマスと、操作したマスからの段数（連鎖の演出の遅れに使う）
export type Opened = { index: number; depth: number };

export type RevealResult = {
  board: Board;
  // 新しく開いた安全なマス
  opened: Opened[];
  // 踏んだ地雷（なければ null）
  exploded: number | null;
};

export function createBoard(rows: number, cols: number, mines: number): Board {
  return {
    rows,
    cols,
    mines,
    cells: Array.from({ length: rows * cols }, () => ({ mine: false, adjacent: 0, status: "hidden" as const })),
    generated: false,
  };
}

export function neighbors(rows: number, cols: number, index: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const result: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && c >= 0 && r < rows && c < cols) {
        result.push(r * cols + c);
      }
    }
  }
  return result;
}

// 地雷をランダムに置く（safe のマスには置かない）。数字も計算する
function layMines(rows: number, cols: number, mines: number, safe: Set<number>, random: () => number): MineCell[] {
  const candidates: number[] = [];
  for (let i = 0; i < rows * cols; i++) {
    if (!safe.has(i)) candidates.push(i);
  }
  const count = Math.min(mines, candidates.length);
  // 先頭から count 個だけのフィッシャー–イェーツ
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const mineSet = new Set(candidates.slice(0, count));
  return Array.from({ length: rows * cols }, (_, i) => ({
    mine: mineSet.has(i),
    adjacent: neighbors(rows, cols, i).filter((n) => mineSet.has(n)).length,
    status: "hidden" as const,
  }));
}

// 最初に start を開けたところから、勘に頼らず（論理だけで）すべての安全なマスを開けられるか。
// 人が使う基本の推理（数字と周りの未確定マスの数の一致、2つの数字の包含・差）だけで解けるものを「解ける」とする
export function isSolvable(cells: MineCell[], rows: number, cols: number, start: number): boolean {
  const size = rows * cols;
  // 0: 未確定 / 1: 開いた（安全） / 2: 地雷と確定
  const known = new Uint8Array(size);
  const adj = cells.map((_, i) => neighbors(rows, cols, i));
  const totalMines = cells.filter((c) => c.mine).length;
  let openedCount = 0;
  let mineCount = 0;
  const safeTotal = size - totalMines;

  const queue: number[] = [];
  function markSafe(i: number) {
    if (known[i] !== 0) return;
    known[i] = 1;
    openedCount++;
    queue.push(i);
  }
  function markMine(i: number) {
    if (known[i] !== 0) return;
    known[i] = 2;
    mineCount++;
  }
  function drain() {
    while (queue.length > 0) {
      const i = queue.pop()!;
      if (cells[i].mine) return false;
      if (cells[i].adjacent === 0) {
        for (const n of adj[i]) markSafe(n);
      }
    }
    return true;
  }

  markSafe(start);
  if (!drain()) return false;

  type Constraint = { cells: number[]; mines: number };
  while (openedCount < safeTotal) {
    let progress = false;

    // 開いた数字マスごとに「未確定のマスのうち、地雷が何個か」を集める
    const constraints: Constraint[] = [];
    for (let i = 0; i < size; i++) {
      if (known[i] !== 1 || cells[i].adjacent === 0) continue;
      const unknown: number[] = [];
      let flagged = 0;
      for (const n of adj[i]) {
        if (known[n] === 0) unknown.push(n);
        else if (known[n] === 2) flagged++;
      }
      if (unknown.length === 0) continue;
      const mines = cells[i].adjacent - flagged;
      if (mines === 0) {
        unknown.forEach(markSafe);
        progress = true;
      } else if (mines === unknown.length) {
        unknown.forEach(markMine);
        progress = true;
      } else {
        constraints.push({ cells: unknown, mines });
      }
    }

    // 2つの数字の組み合わせ: A の未確定マスが B に含まれる、または差の数が地雷の数の差と一致する
    if (!progress) {
      for (let a = 0; a < constraints.length && !progress; a++) {
        const A = constraints[a];
        const setA = new Set(A.cells);
        for (let b = 0; b < constraints.length && !progress; b++) {
          if (a === b) continue;
          const B = constraints[b];
          if (!B.cells.some((c) => setA.has(c))) continue;
          const setB = new Set(B.cells);
          const onlyA = A.cells.filter((c) => !setB.has(c));
          const onlyB = B.cells.filter((c) => !setA.has(c));
          if (onlyA.length === 0 && onlyB.length > 0) {
            // A ⊆ B: B だけのマスの地雷は B − A 個
            const rest = B.mines - A.mines;
            if (rest === 0) {
              onlyB.forEach(markSafe);
              progress = true;
            } else if (rest === onlyB.length) {
              onlyB.forEach(markMine);
              progress = true;
            }
          } else if (onlyA.length > 0 && A.mines - B.mines === onlyA.length) {
            // A だけのマスがすべて地雷でないと数が合わない → B だけのマスはすべて安全
            onlyA.forEach(markMine);
            onlyB.forEach(markSafe);
            progress = true;
          }
        }
      }
    }

    // 残りの地雷の数: 未確定のマスがすべて地雷、またはすべて安全とわかる場合
    if (!progress) {
      const unknown: number[] = [];
      for (let i = 0; i < size; i++) if (known[i] === 0) unknown.push(i);
      const restMines = totalMines - mineCount;
      if (restMines === 0) {
        unknown.forEach(markSafe);
        progress = unknown.length > 0;
      } else if (restMines === unknown.length) {
        unknown.forEach(markMine);
        progress = true;
      }
    }

    if (!drain()) return false;
    if (!progress) return false;
  }
  return true;
}

export type GenerateResult = { board: Board; noGuess: boolean; attempts: number };

// 最初に開けるマス first が決まったところで地雷を置く。first とその周りには置かない（必ず広く開く）。
// 論理だけで解ける盤面になるまで作り直す
export function generateMines(
  board: Board,
  first: number,
  random: () => number = Math.random,
  maxAttempts: number = GENERATE_MAX_ATTEMPTS,
): GenerateResult {
  const { rows, cols, mines } = board;
  const safe = new Set([first, ...neighbors(rows, cols, first)]);
  let cells: MineCell[] = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    cells = layMines(rows, cols, mines, safe, random);
    if (isSolvable(cells, rows, cols, first)) {
      return { board: { ...board, cells, generated: true }, noGuess: true, attempts: attempt };
    }
  }
  return { board: { ...board, cells, generated: true }, noGuess: false, attempts: maxAttempts };
}

// starts のマスを開ける。数字が0のマスは周りも続けて開ける（旗のマスは開けない）
function revealFrom(board: Board, starts: number[]): RevealResult {
  const cells = board.cells.slice();
  const opened: Opened[] = [];
  let exploded: number | null = null;
  const queue: Opened[] = [];
  for (const index of starts) {
    if (cells[index].status !== "hidden") continue;
    if (cells[index].mine) {
      cells[index] = { ...cells[index], status: "open" };
      exploded ??= index;
      continue;
    }
    cells[index] = { ...cells[index], status: "open" };
    queue.push({ index, depth: 0 });
  }
  // 幅優先で広げ、段数を演出の遅れに使う
  for (let head = 0; head < queue.length; head++) {
    const item = queue[head];
    opened.push(item);
    if (cells[item.index].adjacent !== 0) continue;
    for (const n of neighbors(board.rows, board.cols, item.index)) {
      if (cells[n].status !== "hidden" || cells[n].mine) continue;
      cells[n] = { ...cells[n], status: "open" };
      queue.push({ index: n, depth: item.depth + 1 });
    }
  }
  return { board: { ...board, cells }, opened, exploded };
}

// 閉じたマスを開ける
export function openCell(board: Board, index: number): RevealResult {
  if (board.cells[index].status !== "hidden") {
    return { board, opened: [], exploded: null };
  }
  return revealFrom(board, [index]);
}

// 開いた数字のマスで、周りの旗の数が数字と同じなら、残りの閉じたマスをまとめて開ける（旗が間違っていれば地雷を踏む）
export function chordCell(board: Board, index: number): RevealResult {
  const cell = board.cells[index];
  const none = { board, opened: [], exploded: null };
  if (cell.status !== "open" || cell.adjacent === 0) return none;
  const around = neighbors(board.rows, board.cols, index);
  const flags = around.filter((n) => board.cells[n].status === "flag").length;
  if (flags !== cell.adjacent) return none;
  return revealFrom(board, around);
}

// 閉じたマスに旗を立てる / 外す
export function toggleFlag(board: Board, index: number): Board {
  const cell = board.cells[index];
  if (cell.status === "open") return board;
  const cells = board.cells.slice();
  cells[index] = { ...cell, status: cell.status === "flag" ? "hidden" : "flag" };
  return { ...board, cells };
}

// 開いた数字のマスか（まとめて開ける操作の対象）
export function canChord(board: Board, index: number): boolean {
  const cell = board.cells[index];
  return cell.status === "open" && cell.adjacent > 0;
}

export function isCleared(board: Board): boolean {
  return board.generated && board.cells.every((c) => c.mine || c.status === "open");
}

// クリアしたとき、残りの地雷すべてに旗を立てる
export function flagAllMines(board: Board): Board {
  return { ...board, cells: board.cells.map((c) => (c.mine && c.status !== "flag" ? { ...c, status: "flag" } : c)) };
}

export function countFlags(board: Board): number {
  return board.cells.filter((c) => c.status === "flag").length;
}

export function safeCellCount(board: Board): number {
  return board.rows * board.cols - board.mines;
}

export function openScore(openedCount: number): number {
  return openedCount * SCORE_PER_CELL;
}

export function clearBonus(stage: number): number {
  return STAGE_CLEAR_BONUS * stage;
}

// 速くクリアするほど高い。経過時間に比例して減り、「安全なマスの数 × TIME_BONUS_MS_PER_CELL」で0になる
export function timeBonus(safeCells: number, elapsedMs: number): number {
  const limit = safeCells * TIME_BONUS_MS_PER_CELL;
  return Math.round(safeCells * TIME_BONUS_PER_CELL * Math.max(0, 1 - elapsedMs / limit));
}
