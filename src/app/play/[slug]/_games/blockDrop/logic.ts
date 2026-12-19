import {
  BACK_TO_BACK_MULTIPLIER,
  COMBO_POINTS,
  HARD_DROP_POINTS,
  LINE_POINTS,
  LINES_PER_LEVEL,
  LOCK_DELAY,
  MAX_GRAVITY_LEVEL,
  MAX_LOCK_RESETS,
  NEXT_COUNT,
  SOFT_DROP_INTERVAL,
  SOFT_DROP_POINTS,
} from "@/app/play/[slug]/_games/blockDrop/constants";
import {
  PIECE_TYPES,
  SHAPES,
  kickOffsets,
  type PieceType,
  type Point,
  type Rotation,
} from "@/app/play/[slug]/_games/blockDrop/pieces";

export const BOARD_WIDTH = 10;
export const VISIBLE_ROWS = 20;
// 盤面の上の見えない段（出現直後に回せるようにする）
export const HIDDEN_ROWS = 2;
export const BOARD_HEIGHT = VISIBLE_ROWS + HIDDEN_ROWS;

const SPAWN_X = 3;
// 出現時、ブロックの横長の段が見える範囲の一番上の段に来る位置
const SPAWN_Y = HIDDEN_ROWS - 1;

// 盤面のマス。null は空き
export type BoardCell = PieceType | null;
export type Board = BoardCell[][];

export type ActivePiece = { type: PieceType; rotation: Rotation; x: number; y: number };

export type BlockDropState = {
  board: Board;
  active: ActivePiece | null;
  // これから出るブロック（先頭が次）。7種を1セットにして混ぜたものを、足りなくなったら継ぎ足す
  queue: PieceType[];
  hold: PieceType | null;
  // 今のブロックでホールドを使ったか（1つのブロックにつき1回まで）
  holdUsed: boolean;
  score: number;
  lines: number;
  level: number;
  // 連続でラインを消している回数（-1: 直前の固定で消していない）
  combo: number;
  // 直前に消したのが4ライン消しか
  backToBack: boolean;
  // 落下・固定の時間の管理（秒）
  gravityTimer: number;
  lockTimer: number;
  lockResets: number;
  // 今のブロックが到達した一番下の段（ここより下に落ちたら、猶予を延ばせる回数を戻す）
  lowestY: number;
  over: boolean;
};

export type ClearEvent = {
  type: "clear";
  // 消した段（盤面の行番号。消す前の位置）
  rows: number[];
  points: number;
  combo: number;
  backToBack: boolean;
};

export type BlockDropEvent =
  | { type: "lock"; cells: Point[] }
  | ClearEvent
  | { type: "levelUp"; level: number }
  | { type: "hardDrop"; distance: number }
  | { type: "gameOver" };

export type StepResult = { state: BlockDropState; events: BlockDropEvent[] };

function shuffledBag(random: () => number): PieceType[] {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function fillQueue(queue: PieceType[], random: () => number): PieceType[] {
  let next = queue;
  // 出す1個 + NEXT の数より少なくなったら継ぎ足す
  while (next.length <= NEXT_COUNT) {
    next = [...next, ...shuffledBag(random)];
  }
  return next;
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, () => Array<BoardCell>(BOARD_WIDTH).fill(null));
}

export function pieceCells(piece: ActivePiece): Point[] {
  return SHAPES[piece.type][piece.rotation].map(({ x, y }) => ({ x: piece.x + x, y: piece.y + y }));
}

export function collides(board: Board, piece: ActivePiece): boolean {
  return pieceCells(piece).some(
    ({ x, y }) => x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT || (y >= 0 && board[y][x] !== null),
  );
}

function isGrounded(board: Board, piece: ActivePiece): boolean {
  return collides(board, { ...piece, y: piece.y + 1 });
}

// 落とした先の位置（ゴーストの表示とハードドロップに使う）
export function dropPosition(board: Board, piece: ActivePiece): ActivePiece {
  let y = piece.y;
  while (!collides(board, { ...piece, y: y + 1 })) y++;
  return { ...piece, y };
}

// レベルごとの1段落ちる時間（秒）。一般的な落ち物パズルの速さの曲線
export function gravityInterval(level: number): number {
  const l = Math.min(level, MAX_GRAVITY_LEVEL);
  return Math.pow(0.8 - (l - 1) * 0.007, l - 1);
}

export function levelForLines(lines: number): number {
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

// 新しいブロックを出す。出る場所がふさがっていたらゲームオーバー
function spawn(state: BlockDropState, type: PieceType): BlockDropState {
  const active: ActivePiece = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
  const base = { ...state, gravityTimer: 0, lockTimer: 0, lockResets: 0, lowestY: active.y };
  if (collides(state.board, active)) {
    return { ...base, active: null, over: true };
  }
  return { ...base, active };
}

function spawnFromQueue(state: BlockDropState, random: () => number): BlockDropState {
  const [type, ...rest] = state.queue;
  return spawn({ ...state, queue: fillQueue(rest, random), holdUsed: false }, type);
}

export function createInitialState(random: () => number = Math.random): BlockDropState {
  return {
    board: createEmptyBoard(),
    active: null,
    queue: fillQueue([], random),
    hold: null,
    holdUsed: false,
    score: 0,
    lines: 0,
    level: 1,
    combo: -1,
    backToBack: false,
    gravityTimer: 0,
    lockTimer: 0,
    lockResets: 0,
    lowestY: 0,
    over: false,
  };
}

// 最初のブロックを出してゲームを始める
export function start(state: BlockDropState, random: () => number = Math.random): BlockDropState {
  if (state.active || state.over) return state;
  return spawnFromQueue(state, random);
}

// 着地している間に動かしたら、固定までの猶予を延ばす（回数に上限あり）
function afterManipulation(state: BlockDropState, piece: ActivePiece): BlockDropState {
  let next = { ...state, active: piece };
  if (piece.y > next.lowestY) {
    next = { ...next, lowestY: piece.y, lockResets: 0, lockTimer: 0 };
  } else if (next.lockResets < MAX_LOCK_RESETS && next.lockTimer > 0) {
    next = { ...next, lockTimer: 0, lockResets: next.lockResets + 1 };
  }
  return next;
}

export function move(state: BlockDropState, dx: number): { state: BlockDropState; moved: boolean } {
  const piece = state.active;
  if (!piece || state.over) return { state, moved: false };
  const moved = { ...piece, x: piece.x + dx };
  if (collides(state.board, moved)) return { state, moved: false };
  return { state: afterManipulation(state, moved), moved: true };
}

// direction: 1 で右回転、-1 で左回転。回した先がふさがっていれば、壁蹴りの表の順にずらして試す
export function rotate(state: BlockDropState, direction: 1 | -1): { state: BlockDropState; rotated: boolean } {
  const piece = state.active;
  if (!piece || state.over) return { state, rotated: false };
  const to = ((piece.rotation + direction + 4) % 4) as Rotation;
  for (const offset of kickOffsets(piece.type, piece.rotation, to)) {
    const rotated = { ...piece, rotation: to, x: piece.x + offset.x, y: piece.y + offset.y };
    if (!collides(state.board, rotated)) {
      return { state: afterManipulation(state, rotated), rotated: true };
    }
  }
  return { state, rotated: false };
}

// 今のブロックをとっておき、とっておいたブロック（なければ次のブロック）を出す
export function hold(state: BlockDropState, random: () => number = Math.random): BlockDropState {
  const piece = state.active;
  if (!piece || state.over || state.holdUsed) return state;
  const held = piece.type;
  if (state.hold === null) {
    return { ...spawnFromQueue({ ...state, hold: held }, random), holdUsed: true };
  }
  return { ...spawn({ ...state, hold: held }, state.hold), holdUsed: true };
}

// 1〜4ライン消しの点（コンボ・4ライン消しの連続を含む）
export function clearPoints(lines: number, level: number, combo: number, backToBack: boolean): number {
  const base = LINE_POINTS[lines] * level * (backToBack ? BACK_TO_BACK_MULTIPLIER : 1);
  const comboBonus = combo > 0 ? COMBO_POINTS * combo * level : 0;
  return Math.round(base + comboBonus);
}

// 今のブロックを盤面に固定し、そろった段を消して、次のブロックを出す
function lock(state: BlockDropState, random: () => number): StepResult {
  const piece = state.active!;
  const cells = pieceCells(piece);
  const events: BlockDropEvent[] = [{ type: "lock", cells }];
  const board = state.board.map((row) => row.slice());
  for (const { x, y } of cells) {
    if (y >= 0) board[y][x] = piece.type;
  }

  // 見える範囲より上だけに固定されたら、ゲームオーバー
  if (cells.every(({ y }) => y < HIDDEN_ROWS)) {
    events.push({ type: "gameOver" });
    return { state: { ...state, board, active: null, over: true }, events };
  }

  const fullRows = board.flatMap((row, y) => (row.every((cell) => cell !== null) ? [y] : []));
  let next: BlockDropState = { ...state, board, active: null };
  if (fullRows.length > 0) {
    const remaining = board.filter((_, y) => !fullRows.includes(y));
    const cleared = [
      ...Array.from({ length: fullRows.length }, () => Array<BoardCell>(BOARD_WIDTH).fill(null)),
      ...remaining,
    ];
    const fourLines = fullRows.length === 4;
    const backToBack = fourLines && state.backToBack;
    const combo = state.combo + 1;
    const points = clearPoints(fullRows.length, state.level, combo, backToBack);
    const lines = state.lines + fullRows.length;
    const level = levelForLines(lines);
    events.push({ type: "clear", rows: fullRows, points, combo, backToBack });
    if (level > state.level) events.push({ type: "levelUp", level });
    next = { ...next, board: cleared, score: state.score + points, lines, level, combo, backToBack: fourLines };
  } else {
    next = { ...next, combo: -1 };
  }

  next = spawnFromQueue(next, random);
  if (next.over) events.push({ type: "gameOver" });
  return { state: next, events };
}

export function hardDrop(state: BlockDropState, random: () => number = Math.random): StepResult {
  const piece = state.active;
  if (!piece || state.over) return { state, events: [] };
  const dropped = dropPosition(state.board, piece);
  const distance = dropped.y - piece.y;
  const result = lock({ ...state, active: dropped, score: state.score + distance * HARD_DROP_POINTS }, random);
  return { state: result.state, events: [{ type: "hardDrop", distance }, ...result.events] };
}

// 時間を dt 秒進める。softDrop の間は速く落とし、1段ごとに点を足す
export function tick(
  state: BlockDropState,
  dt: number,
  softDrop: boolean,
  random: () => number = Math.random,
): StepResult {
  const piece = state.active;
  if (!piece || state.over) return { state, events: [] };

  let next = state;
  let current = piece;
  if (!isGrounded(next.board, current)) {
    const interval = softDrop ? Math.min(gravityInterval(next.level), SOFT_DROP_INTERVAL) : gravityInterval(next.level);
    // ソフトドロップを始めた瞬間に、それまでの経過時間でまとめて落ちないよう、間隔までに抑える
    let timer = Math.min(next.gravityTimer, interval) + dt;
    let fallen = 0;
    while (timer >= interval && !isGrounded(next.board, current)) {
      current = { ...current, y: current.y + 1 };
      timer -= interval;
      fallen++;
    }
    const grounded = isGrounded(next.board, current);
    next = {
      ...next,
      active: current,
      gravityTimer: grounded ? 0 : timer,
      score: next.score + (softDrop ? fallen * SOFT_DROP_POINTS : 0),
    };
    if (current.y > next.lowestY) {
      next = { ...next, lowestY: current.y, lockResets: 0, lockTimer: 0 };
    }
    return { state: next, events: [] };
  }

  // 着地している: 猶予が過ぎたら固定する
  const lockTimer = next.lockTimer + dt;
  if (lockTimer >= LOCK_DELAY) {
    return lock(next, random);
  }
  return { state: { ...next, lockTimer, gravityTimer: 0 }, events: [] };
}
