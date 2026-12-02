// ブロックパズルのゲームロジック（React 非依存の純粋関数。乱数は引数で差し替えられる）
import {
  ALL_CLEAR_BONUS,
  CELL_POINTS,
  COMBO_KEEP_MOVES,
  DEAL_RETRIES,
  LARGE_RAMP_PLACEMENTS,
  LARGE_START_RATE,
  LINE_POINTS,
} from "@/app/play/[slug]/_games/blockPuzzle/constants";
import { SHAPES, type Shape } from "@/app/play/[slug]/_games/blockPuzzle/pieces";

export const BOARD_SIZE = 8;
export const HAND_SIZE = 3;

// 盤面。row * BOARD_SIZE + col の位置に、ブロックの配色の番号（空きは null）
export type Board = (number | null)[];

export type Piece = {
  // 描画時の key に使う（同じ値を使い回さない）
  id: number;
  shape: Shape;
};

export type GameState = {
  board: Board;
  // 手持ちのピース。置いたところは null になり、3つとも置いたら次の3つを配る
  hand: (Piece | null)[];
  score: number;
  // 続けてラインを消した回数（0 ならコンボなし）
  combo: number;
  // コンボ中に、ラインを消さずに置いた手数
  missStreak: number;
  // これまでに置いたピースの数
  placed: number;
  nextId: number;
  over: boolean;
};

export type PlaceResult = {
  state: GameState;
  gained: number;
  // ブロックを置いたマス
  placedCells: number[];
  // 消えたマスと、消える前の配色
  clearedCells: { index: number; color: number }[];
  lines: number;
  // このラインを消したときのコンボ（消していなければ 0）
  combo: number;
  allClear: boolean;
};

type Random = () => number;

export function cellIndex(row: number, col: number): number {
  return row * BOARD_SIZE + col;
}

// 形を (row, col) を左上にして置いたときのマス。盤面からはみ出すか、ブロックと重なるなら null
export function targetCells(board: Board, shape: Shape, row: number, col: number): number[] | null {
  if (row < 0 || col < 0 || row + shape.rows > BOARD_SIZE || col + shape.cols > BOARD_SIZE) {
    return null;
  }
  const cells = shape.cells.map((cell) => cellIndex(row + cell.row, col + cell.col));
  return cells.every((index) => board[index] === null) ? cells : null;
}

export function canPlaceAnywhere(board: Board, shape: Shape): boolean {
  for (let row = 0; row + shape.rows <= BOARD_SIZE; row++) {
    for (let col = 0; col + shape.cols <= BOARD_SIZE; col++) {
      if (targetCells(board, shape, row, col)) {
        return true;
      }
    }
  }
  return false;
}

// 埋まった行・列のマス（行と列が重なるマスは1回だけ）と、ラインの本数
export function filledLines(board: Board): { cells: number[]; lines: number } {
  const cells = new Set<number>();
  let lines = 0;
  for (let i = 0; i < BOARD_SIZE; i++) {
    const row = Array.from({ length: BOARD_SIZE }, (_, col) => cellIndex(i, col));
    const column = Array.from({ length: BOARD_SIZE }, (_, r) => cellIndex(r, i));
    for (const line of [row, column]) {
      if (line.every((index) => board[index] !== null)) {
        lines++;
        line.forEach((index) => cells.add(index));
      }
    }
  }
  return { cells: [...cells], lines };
}

// 置いたらどうなるか（ドラッグ中の予告）。置けなければ null
export function previewPlacement(
  board: Board,
  shape: Shape,
  row: number,
  col: number,
): { cells: number[]; clearing: number[] } | null {
  const cells = targetCells(board, shape, row, col);
  if (!cells) {
    return null;
  }
  const next = [...board];
  cells.forEach((index) => (next[index] = shape.color));
  return { cells, clearing: filledLines(next).cells };
}

export function lineScore(lines: number, combo: number): number {
  return LINE_POINTS * lines * lines * combo;
}

function shapeWeight(shape: Shape, placed: number): number {
  if (!shape.large || placed >= LARGE_RAMP_PLACEMENTS) {
    return shape.weight;
  }
  return shape.weight * (LARGE_START_RATE + ((1 - LARGE_START_RATE) * placed) / LARGE_RAMP_PLACEMENTS);
}

function pickShape(shapes: Shape[], placed: number, random: Random): Shape {
  const weights = shapes.map((shape) => shapeWeight(shape, placed));
  let rest = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < shapes.length; i++) {
    rest -= weights[i];
    if (rest < 0) {
      return shapes[i];
    }
  }
  return shapes[shapes.length - 1];
}

// 手持ちを配る。どれも置けない3つにはしない（配り直し、それでもだめなら1つを置ける形に差し替える）
export function dealHand(
  board: Board,
  placed: number,
  nextId: number,
  random: Random = Math.random,
): { hand: Piece[]; nextId: number } {
  let shapes: Shape[] = [];
  for (let attempt = 0; attempt <= DEAL_RETRIES; attempt++) {
    shapes = Array.from({ length: HAND_SIZE }, () => pickShape(SHAPES, placed, random));
    if (shapes.some((shape) => canPlaceAnywhere(board, shape))) {
      break;
    }
  }
  if (!shapes.some((shape) => canPlaceAnywhere(board, shape))) {
    // 1マスのピースはどこかに必ず置ける（埋まった行・列は消えるので、盤面が全部埋まることはない）
    const placeable = SHAPES.filter((shape) => canPlaceAnywhere(board, shape));
    shapes[Math.floor(random() * HAND_SIZE)] = pickShape(placeable, placed, random);
  }
  return { hand: shapes.map((shape, i) => ({ id: nextId + i, shape })), nextId: nextId + shapes.length };
}

function isStuck(board: Board, hand: (Piece | null)[]): boolean {
  return hand.every((piece) => piece === null || !canPlaceAnywhere(board, piece.shape));
}

export function createInitialState(random: Random = Math.random): GameState {
  const board: Board = Array(BOARD_SIZE * BOARD_SIZE).fill(null);
  const { hand, nextId } = dealHand(board, 0, 0, random);
  return { board, hand, score: 0, combo: 0, missStreak: 0, placed: 0, nextId, over: false };
}

// 手持ちの handIndex 番目を (row, col) を左上にして置く。置けなければ null
export function place(
  state: GameState,
  handIndex: number,
  row: number,
  col: number,
  random: Random = Math.random,
): PlaceResult | null {
  const piece = state.hand[handIndex];
  if (state.over || !piece) {
    return null;
  }
  const placedCells = targetCells(state.board, piece.shape, row, col);
  if (!placedCells) {
    return null;
  }

  const board = [...state.board];
  placedCells.forEach((index) => (board[index] = piece.shape.color));
  const { cells, lines } = filledLines(board);
  const clearedCells = cells.map((index) => ({ index, color: board[index] as number }));
  cells.forEach((index) => (board[index] = null));

  let gained = placedCells.length * CELL_POINTS;
  let combo = state.combo;
  let missStreak = state.missStreak;
  const allClear = lines > 0 && board.every((cell) => cell === null);
  if (lines > 0) {
    combo++;
    missStreak = 0;
    gained += lineScore(lines, combo);
    if (allClear) {
      gained += ALL_CLEAR_BONUS;
    }
  } else if (combo > 0) {
    missStreak++;
    if (missStreak >= COMBO_KEEP_MOVES) {
      combo = 0;
      missStreak = 0;
    }
  }

  const placed = state.placed + 1;
  let hand = state.hand.map((held, i) => (i === handIndex ? null : held));
  let nextId = state.nextId;
  if (hand.every((held) => held === null)) {
    ({ hand, nextId } = dealHand(board, placed, nextId, random));
  }

  return {
    state: {
      board,
      hand,
      score: state.score + gained,
      combo,
      missStreak,
      placed,
      nextId,
      over: isStuck(board, hand),
    },
    gained,
    placedCells,
    clearedCells,
    lines,
    combo: lines > 0 ? combo : 0,
    allClear,
  };
}
