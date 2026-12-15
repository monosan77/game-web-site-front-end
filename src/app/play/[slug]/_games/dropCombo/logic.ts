// ドロップコンボのルール。React 非依存の純粋関数
import {
  COLS,
  COMBO_STEP,
  COMBO_TIERS,
  DROP_COLORS,
  POINTS_PER_DROP,
  ROWS,
  SHAPES,
  type ShapeKind,
} from "@/app/play/[slug]/_games/dropCombo/constants";

export const CELL_COUNT = ROWS * COLS;

// fall: 直前に落ちてきたマス数（新しいドロップは上から入ってきた数）。演出に使う
export type Drop = { id: number; color: number; fall: number };
// マスの番号は 行 × 列数 + 列
export type Board = Drop[];
export type Random = () => number;
// 3つ以上並んで消えるかたまり（同じ色で、並んだところどうしがつながっているもの）。1つが1コンボ
export type Group = { color: number; cells: number[]; shape: ShapeKind | null };

export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const colOf = (cell: number) => cell % COLS;

const randomColor = (random: Random) => Math.floor(random() * DROP_COLORS.length);

export function isAdjacent(a: number, b: number): boolean {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
}

// 並んでいるところがない盤面を作る（動かす前に消えないように）
export function createBoard(random: Random = Math.random): Board {
  const board: Board = [];
  for (let cell = 0; cell < CELL_COUNT; cell++) {
    const row = rowOf(cell);
    const col = colOf(cell);
    let color: number;
    do {
      color = randomColor(random);
    } while (
      (col >= 2 && board[cell - 1].color === color && board[cell - 2].color === color) ||
      (row >= 2 && board[cell - COLS].color === color && board[cell - 2 * COLS].color === color)
    );
    board.push({ id: cell, color, fall: ROWS });
  }
  return board;
}

// 2つのマスのドロップを入れ替える
export function swap(board: Board, a: number, b: number): Board {
  const next = board.map((drop) => ({ ...drop, fall: 0 }));
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

// たて・よこに3つ以上並んでいるマス
function matchedCells(board: Board): boolean[] {
  const matched = new Array<boolean>(CELL_COUNT).fill(false);
  const mark = (cells: number[]) => {
    if (cells.length >= 3) cells.forEach((cell) => (matched[cell] = true));
  };
  for (const [outer, inner, at] of [
    [ROWS, COLS, (o: number, i: number) => o * COLS + i],
    [COLS, ROWS, (o: number, i: number) => i * COLS + o],
  ] as const) {
    for (let o = 0; o < outer; o++) {
      let run: number[] = [];
      for (let i = 0; i < inner; i++) {
        const cell = at(o, i);
        if (run.length > 0 && board[run[0]].color !== board[cell].color) {
          mark(run);
          run = [];
        }
        run.push(cell);
      }
      mark(run);
    }
  }
  return matched;
}

// 消えるかたまり。上の行・左の列にあるものから順に並べる（消える順番）
export function findGroups(board: Board): Group[] {
  const matched = matchedCells(board);
  const seen = new Array<boolean>(CELL_COUNT).fill(false);
  const groups: Group[] = [];
  for (let start = 0; start < CELL_COUNT; start++) {
    if (!matched[start] || seen[start]) continue;
    const color = board[start].color;
    const cells: number[] = [];
    const stack = [start];
    seen[start] = true;
    while (stack.length > 0) {
      const cell = stack.pop()!;
      cells.push(cell);
      const neighbors = [
        rowOf(cell) > 0 ? cell - COLS : -1,
        rowOf(cell) < ROWS - 1 ? cell + COLS : -1,
        colOf(cell) > 0 ? cell - 1 : -1,
        colOf(cell) < COLS - 1 ? cell + 1 : -1,
      ];
      for (const next of neighbors) {
        if (next >= 0 && matched[next] && !seen[next] && board[next].color === color) {
          seen[next] = true;
          stack.push(next);
        }
      }
    }
    cells.sort((a, b) => a - b);
    groups.push({ color, cells, shape: shapeOf(cells) });
  }
  return groups;
}

// かたまりの形。ボーナスの高いものから順に調べる
export function shapeOf(cells: number[]): ShapeKind | null {
  const set = new Set(cells);
  const has = (row: number, col: number) =>
    row >= 0 && col >= 0 && row < ROWS && col < COLS && set.has(row * COLS + col);

  // 3×3 の四角を含む
  for (const cell of cells) {
    const row = rowOf(cell);
    const col = colOf(cell);
    let full = true;
    for (let dr = 0; dr < 3 && full; dr++) {
      for (let dc = 0; dc < 3 && full; dc++) full = has(row + dr, col + dc);
    }
    if (full) return "square";
  }

  // ちょうど5個で、よこ3個とたて3個が1マスで重なっている形（十字・L字・T字）
  if (cells.length === 5) {
    for (const cell of cells) {
      const row = rowOf(cell);
      const col = colOf(cell);
      // cell を重なりのマスとして、よこ3個・たて3個の並び方を探す（重なりが並びの何番目か: 0〜2）
      for (let h = 0; h < 3; h++) {
        if (![0, 1, 2].every((i) => has(row, col - h + i))) continue;
        for (let v = 0; v < 3; v++) {
          if (![0, 1, 2].every((i) => has(row - v + i, col))) continue;
          if (h === 1 && v === 1) return "cross";
          if (h !== 1 && v !== 1) return "l";
          return "t";
        }
      }
    }
  }

  const sameRow = cells.every((cell) => rowOf(cell) === rowOf(cells[0]));
  const sameCol = cells.every((cell) => colOf(cell) === colOf(cells[0]));
  if (cells.length >= 5 && (sameRow || sameCol)) return "line";
  if (cells.length >= 4) return "four";
  return null;
}

// かたまり1つの点（倍率をかける前）
export function groupPoints(group: Group): number {
  return group.cells.length * POINTS_PER_DROP + (group.shape ? SHAPES[group.shape].bonus : 0);
}

// コンボの段階（0〜COMBO_TIERS.length）。演出の強さに使う
export function comboTier(combo: number): number {
  return COMBO_TIERS.filter((min) => combo >= min).length;
}

export function comboMultiplier(combo: number): number {
  return 1 + COMBO_STEP * Math.max(0, combo - 1);
}

// 1回の操作で消えたかたまり全部（落ちてきてそろった分も含む）の点
export function movePoints(groups: Group[]): number {
  if (groups.length === 0) return 0;
  const base = groups.reduce((sum, group) => sum + groupPoints(group), 0);
  return Math.round(base * comboMultiplier(groups.length));
}

// 消えたマスに上のドロップを落とし、空いたところに新しいドロップを入れる
export function clearAndFall(
  board: Board,
  cleared: number[],
  nextId: number,
  random: Random = Math.random,
): { board: Board; nextId: number } {
  const gone = new Set(cleared);
  const next: Board = new Array(CELL_COUNT);
  let id = nextId;
  for (let col = 0; col < COLS; col++) {
    let target = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row--) {
      const cell = row * COLS + col;
      if (gone.has(cell)) continue;
      next[target * COLS + col] = { ...board[cell], fall: target - row };
      target--;
    }
    const added = target + 1;
    for (let row = target; row >= 0; row--) {
      next[row * COLS + col] = { id: id++, color: randomColor(random), fall: added };
    }
  }
  return { board: next, nextId: id };
}

// 1回の操作のあとに起きることを全部まとめて計算する（自動の打ち手・テスト用）。
// steps は「消えるかたまり → 落ちる」の1回ずつ
export function resolveAll(
  board: Board,
  nextId: number,
  random: Random = Math.random,
): { board: Board; nextId: number; steps: Group[][] } {
  const steps: Group[][] = [];
  let current = board;
  let id = nextId;
  for (;;) {
    const groups = findGroups(current);
    if (groups.length === 0) break;
    steps.push(groups);
    const result = clearAndFall(
      current,
      groups.flatMap((group) => group.cells),
      id,
      random,
    );
    current = result.board;
    id = result.nextId;
  }
  return { board: current, nextId: id, steps };
}
