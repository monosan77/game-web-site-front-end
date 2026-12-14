// ドットつなぎのルール。React 非依存の純粋関数
import { COLS, DOT_COLORS, LOOP_MIN, POINTS_PER_DOT, ROWS } from "@/app/play/[slug]/_games/dotConnect/constants";

export const CELL_COUNT = ROWS * COLS;

// drop: 直前の手で落ちてきたマス数（新しいドットは上から入ってきた数）。演出に使う
export type Dot = { id: number; color: number; drop: number };
// マスの番号は 行 × 列数 + 列
export type Board = Dot[];
// なぞっている線。loopAt は輪にして閉じたマス（閉じていなければ null）
export type Trace = { cells: number[]; loopAt: number | null };
export type Random = () => number;

export const EMPTY_TRACE: Trace = { cells: [], loopAt: null };

const rowOf = (cell: number) => Math.floor(cell / COLS);
const colOf = (cell: number) => cell % COLS;

export function isAdjacent(a: number, b: number): boolean {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
}

const randomColor = (random: Random) => Math.floor(random() * DOT_COLORS.length);

// となり合う同じ色が1組でもあれば、まだつなげる
export function hasMove(board: Board): boolean {
  return board.some((dot, cell) => {
    const right = colOf(cell) < COLS - 1 && board[cell + 1].color === dot.color;
    const down = rowOf(cell) < ROWS - 1 && board[cell + COLS].color === dot.color;
    return right || down;
  });
}

// つなげる組ができるまで、色を塗り直す
function ensureMove(board: Board, random: Random): Board {
  let next = board;
  while (!hasMove(next)) {
    next = next.map((dot) => ({ ...dot, color: randomColor(random) }));
  }
  return next;
}

export function createBoard(random: Random = Math.random): Board {
  const board = Array.from({ length: CELL_COUNT }, (_, id) => ({ id, color: randomColor(random), drop: ROWS }));
  return ensureMove(board, random);
}

// なぞり始め。押したマスから線を始める
export function startTrace(cell: number): Trace {
  return { cells: [cell], loopAt: null };
}

// なぞって cell に入った。線が変わるなら新しい線、変わらないなら null
export function extendTrace(board: Board, trace: Trace, cell: number): Trace | null {
  const { cells, loopAt } = trace;
  const last = cells[cells.length - 1];
  if (cells.length === 0) return null;
  // 輪を閉じたあとは、閉じる前のマスに戻ったときだけ輪をほどく
  if (loopAt !== null) {
    return cell === last ? { cells, loopAt: null } : null;
  }
  // 1つ前のマスに戻ったら、線を1つ縮める
  if (cells.length >= 2 && cell === cells[cells.length - 2]) {
    return { cells: cells.slice(0, -1), loopAt: null };
  }
  if (!isAdjacent(last, cell) || board[cell].color !== board[last].color) return null;
  // もう通ったマスに入ったら、輪にして閉じる
  if (cells.includes(cell)) {
    return cells.length >= LOOP_MIN ? { cells, loopAt: cell } : null;
  }
  return { cells: [...cells, cell], loopAt: null };
}

// 指を離したときに消えるマス。2個以上つないでいなければ空。輪にしたら、その色が全部消える
export function clearedCells(board: Board, trace: Trace): number[] {
  if (trace.cells.length < 2) return [];
  if (trace.loopAt === null) return trace.cells;
  const color = board[trace.cells[0]].color;
  return board.flatMap((dot, cell) => (dot.color === color ? [cell] : []));
}

export const pointsFor = (count: number) => count * POINTS_PER_DOT;

// 消して、上のドットを落とし、空いたところに新しいドットを入れる。
// つなげる組がなくなったら塗り直す（shuffled: true）
export function clearAndFall(
  board: Board,
  cleared: number[],
  nextId: number,
  random: Random = Math.random,
): { board: Board; nextId: number; shuffled: boolean } {
  const gone = new Set(cleared);
  const next: Board = new Array(CELL_COUNT);
  let id = nextId;
  for (let col = 0; col < COLS; col++) {
    // 下から順に、残ったドットを詰める
    let target = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row--) {
      const cell = row * COLS + col;
      if (gone.has(cell)) continue;
      next[target * COLS + col] = { ...board[cell], drop: target - row };
      target--;
    }
    // 空いた上のマスには、新しいドットが上から入ってくる
    const added = target + 1;
    for (let row = target; row >= 0; row--) {
      next[row * COLS + col] = { id: id++, color: randomColor(random), drop: added };
    }
  }
  if (hasMove(next)) return { board: next, nextId: id, shuffled: false };
  return { board: ensureMove(next, random), nextId: id, shuffled: true };
}
