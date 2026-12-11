// 二角取りのルール（React 非依存）
// 盤面は外側に1周の空きを足した (ROWS + 2) × (COLS + 2) のマス。牌は種類の番号、空きは EMPTY。
// 2枚は、空いたマス（外側の1周を含む）だけを通り、曲がりが2回までの線でつながれば消せる
import {
  BASE_SCORE,
  COLS,
  HINT_PENALTY_SECONDS,
  KIND_COUNT,
  MIN_CLEAR_SCORE,
  MISTAKE_PENALTY_SECONDS,
  POINTS_PER_SECOND,
  ROWS,
  SHUFFLE_PENALTY_SECONDS,
} from "@/app/play/[slug]/_games/nikakudori/constants";

export const EMPTY = -1;
export const WIDTH = COLS + 2;
export const HEIGHT = ROWS + 2;
export const MAX_TURNS = 2;

export type Tiles = number[];
export type Random = () => number;

export const rowOf = (cell: number) => Math.floor(cell / WIDTH);
export const colOf = (cell: number) => cell % WIDTH;
export const cellAt = (row: number, col: number) => row * WIDTH + col;

// 牌を置けるマス（外側の1周を除く）
export const PLAY_CELLS: number[] = [];
for (let row = 1; row <= ROWS; row++) {
  for (let col = 1; col <= COLS; col++) PLAY_CELLS.push(cellAt(row, col));
}

const STEPS = [-WIDTH, 1, WIDTH, -1]; // 上・右・下・左

function inside(cell: number, dir: number) {
  const row = rowOf(cell);
  const col = colOf(cell);
  if (dir === 0) return row > 0;
  if (dir === 1) return col < WIDTH - 1;
  if (dir === 2) return row < HEIGHT - 1;
  return col > 0;
}

type Search = {
  turns: Int8Array; // 状態（マス × 向き）ごとの最少の曲がり数。-1 は未到達
  parent: Int32Array; // 1つ前の状態。-1 は出発点のとなり
};

// from から、空いたマスを通って曲がり MAX_TURNS 回までで行ける状態を調べる（曲がりの少ない順に広げる 0-1 BFS）。
// 牌のあるマスには入れるが、そこから先へは進まない（相手の牌の候補）。passable が渡されたら、空きの判定に使う
function search(tiles: Tiles, from: number, passable: (cell: number) => boolean): Search {
  const size = tiles.length * 4;
  const turns = new Int8Array(size).fill(-1);
  const parent = new Int32Array(size).fill(-1);
  const deque: number[] = [];
  let head = 0;
  // 曲がらない移動はその段の中で、曲がる移動は次の段で広げる（曲がり数ごとの段で進める）
  let layer: number[] = [];
  for (let dir = 0; dir < 4; dir++) {
    if (!inside(from, dir)) continue;
    const next = from + STEPS[dir];
    const state = next * 4 + dir;
    turns[state] = 0;
    layer.push(state);
  }
  for (let t = 0; t <= MAX_TURNS && layer.length > 0; t++) {
    deque.length = 0;
    head = 0;
    deque.push(...layer);
    const nextLayer: number[] = [];
    while (head < deque.length) {
      const state = deque[head++];
      // あとから曲がりの少ない道で上書きされた状態は、その段で広げる
      if (turns[state] !== t) continue;
      const cell = state >> 2;
      const dir = state & 3;
      if (!passable(cell)) continue; // 牌のあるマスで止まる
      for (let nd = 0; nd < 4; nd++) {
        if ((nd + 2) % 4 === dir || !inside(cell, nd)) continue;
        const next = cell + STEPS[nd];
        if (next === from) continue;
        const nextState = next * 4 + nd;
        const cost = nd === dir ? t : t + 1;
        if (cost > MAX_TURNS || (turns[nextState] !== -1 && turns[nextState] <= cost)) continue;
        turns[nextState] = cost;
        parent[nextState] = state;
        if (cost === t) deque.push(nextState);
        else nextLayer.push(nextState);
      }
    }
    layer = nextLayer;
  }
  return { turns, parent };
}

const emptyIn = (tiles: Tiles) => (cell: number) => tiles[cell] === EMPTY;

// a と b を結ぶ線（通るマスの並び。a と b を含む）。つながらなければ null。牌の種類は見ない
export function findPath(tiles: Tiles, a: number, b: number): number[] | null {
  if (a === b) return null;
  const { turns, parent } = search(tiles, a, emptyIn(tiles));
  let best = -1;
  for (let dir = 0; dir < 4; dir++) {
    const state = b * 4 + dir;
    if (turns[state] !== -1 && (best === -1 || turns[state] < turns[best])) best = state;
  }
  if (best === -1) return null;
  const path: number[] = [];
  for (let state = best; state !== -1; state = parent[state]) path.push(state >> 2);
  path.push(a);
  return path.reverse();
}

// 線の曲がり角だけを残す（両端を含む）。描くときに使う
export function corners(path: number[]): number[] {
  if (path.length <= 2) return path;
  const result = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    if (path[i] - path[i - 1] !== path[i + 1] - path[i]) result.push(path[i]);
  }
  result.push(path[path.length - 1]);
  return result;
}

// from から線でつながるマス（行き止まりの牌と、通れるマス）
function reachable(tiles: Tiles, from: number, passable: (cell: number) => boolean): Set<number> {
  const { turns } = search(tiles, from, passable);
  const cells = new Set<number>();
  for (let state = 0; state < turns.length; state++) {
    if (turns[state] !== -1) cells.add(state >> 2);
  }
  return cells;
}

export function canMatch(tiles: Tiles, a: number, b: number): boolean {
  return a !== b && tiles[a] !== EMPTY && tiles[a] === tiles[b] && findPath(tiles, a, b) !== null;
}

// 消せるペアを1つ探す（なければ null）。random を渡すと、探し始める牌をずらす
export function findMove(tiles: Tiles, random: Random = () => 0): [number, number] | null {
  const occupied = PLAY_CELLS.filter((cell) => tiles[cell] !== EMPTY);
  const start = Math.floor(random() * occupied.length);
  for (let i = 0; i < occupied.length; i++) {
    const a = occupied[(start + i) % occupied.length];
    for (const b of reachable(tiles, a, emptyIn(tiles))) {
      if (b !== a && tiles[b] === tiles[a]) return [a, b];
    }
  }
  return null;
}

export function remainingTiles(tiles: Tiles): number {
  return PLAY_CELLS.reduce((count, cell) => count + (tiles[cell] === EMPTY ? 0 : 1), 0);
}

export function removePair(tiles: Tiles, a: number, b: number): Tiles {
  const next = tiles.slice();
  next[a] = EMPTY;
  next[b] = EMPTY;
  return next;
}

function shuffle<T>(items: T[], random: Random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// 盤面の端からの近さ（外側の列・行が 0）
function depthOf(cell: number) {
  const row = rowOf(cell);
  const col = colOf(cell);
  return Math.min(row - 1, ROWS - row, col - 1, COLS - col);
}

// 内側を優先するときの、端からの近さに足すゆらぎ
const DEPTH_JITTER = 1;
// 組の相手は離れたマスを選びやすくする（となりどうしばかりだと簡単で、並びも規則的に見える）。
// 離れ具合（縦横のマス数。DISTANCE_CAP で頭打ち）にかける重み。大きくしすぎると作り直しが増える
const DISTANCE_WEIGHT = 0.75;
const DISTANCE_CAP = 8;
// 空きがこの数以下になったら、残りの組み合わせを全部探す
const TAIL_CELLS = 24;
// 全部探すときに調べる組み合わせの上限（超えたら作り直す）
const TAIL_NODE_LIMIT = 300;
const FILLED = -2;

// slots のマスを、必ず全部消せる2マスずつの組に分ける（置いた順）。だめなら null。
// 逆の手順で作る: 空いたマスどうしで線がつながる2マスを選んで埋めていく。最後に埋めた組から消せば、
// その組を消すときにはあとから埋めた組はもう消えているので、埋めたときと同じ線が通る。
// ランダムに埋めると内側に孤立した空きが残って失敗するので、内側どうしを先に組にし（外側から消していける並びになる）、
// 空きが少なくなったら残りの組み合わせを全部探す
function pairUp(base: Tiles, slots: number[], random: Random): [number, number][] | null {
  const tiles = base.slice();
  const open = new Set(slots);
  for (const cell of slots) tiles[cell] = EMPTY;
  const passable = emptyIn(tiles);
  const pairs: [number, number][] = [];
  const candidatesOf = (a: number) => [...reachable(tiles, a, passable)].filter((cell) => cell !== a && open.has(cell));
  const deepestFirst = (cells: number[], from?: number) =>
    cells
      .map((cell) => {
        const distance =
          from === undefined ? 0 : Math.abs(rowOf(cell) - rowOf(from)) + Math.abs(colOf(cell) - colOf(from));
        const key =
          depthOf(cell) + random() * DEPTH_JITTER + (DISTANCE_WEIGHT * Math.min(distance, DISTANCE_CAP)) / DISTANCE_CAP;
        return { cell, key };
      })
      .sort((x, y) => y.key - x.key)
      .map((item) => item.cell);
  const fill = (a: number, b: number) => {
    tiles[a] = FILLED;
    tiles[b] = FILLED;
    open.delete(a);
    open.delete(b);
    pairs.push([a, b]);
  };
  const unfill = (a: number, b: number) => {
    tiles[a] = EMPTY;
    tiles[b] = EMPTY;
    open.add(a);
    open.add(b);
    pairs.pop();
  };

  while (open.size > TAIL_CELLS) {
    const a = deepestFirst([...open])[0];
    const candidates = candidatesOf(a);
    if (candidates.length === 0) return null;
    fill(a, deepestFirst(candidates, a)[0]);
  }

  // 残りは、相手の候補がいちばん少ないマスから順に、候補を全部試す
  let nodes = 0;
  const solve = (): boolean => {
    if (open.size === 0) return true;
    if (++nodes > TAIL_NODE_LIMIT) return false;
    let a = -1;
    let best: number[] | null = null;
    for (const cell of open) {
      const candidates = candidatesOf(cell);
      if (candidates.length === 0) return false;
      if (!best || candidates.length < best.length) {
        a = cell;
        best = candidates;
      }
    }
    for (const b of shuffle(best ?? [], random)) {
      fill(a, b);
      if (solve()) return true;
      unfill(a, b);
    }
    return false;
  };
  return solve() ? pairs : null;
}

// 種類の並び（ペアの数だけ）を、slots のマスに必ず全部消せるように置く。attempts 回だめなら null
function placePairs(base: Tiles, slots: number[], pairKinds: number[], random: Random, attempts: number): Tiles | null {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const pairs = pairUp(base, slots, random);
    if (!pairs) continue;
    const tiles = base.slice();
    const kinds = shuffle(pairKinds, random);
    pairs.forEach(([a, b], i) => {
      tiles[a] = kinds[i];
      tiles[b] = kinds[i];
    });
    return tiles;
  }
  return null;
}

// ペアごとの種類。種類に順に割りふる（10 × 18・45 種類なら、どの種類も2組＝4枚）
function pairKindsFor(pairs: number): number[] {
  return Array.from({ length: pairs }, (_, i) => i % KIND_COUNT);
}

export function emptyTiles(): Tiles {
  return new Array<number>(WIDTH * HEIGHT).fill(EMPTY);
}

// 必ず全部消せる盤面を作る
export function createBoard(random: Random = Math.random): Tiles {
  const pairKinds = pairKindsFor(PLAY_CELLS.length / 2);
  for (;;) {
    const tiles = placePairs(emptyTiles(), PLAY_CELLS, pairKinds, random, 20);
    if (tiles) return tiles;
  }
}

// 手詰まりのとき、残っている牌を同じマスの中で並べかえる。できるだけ全部消せる並びにし、
// 作れなければ、少なくとも1組は消せる並びにする
export function reshuffle(tiles: Tiles, random: Random = Math.random): Tiles {
  const slots = PLAY_CELLS.filter((cell) => tiles[cell] !== EMPTY);
  const counts = new Map<number, number>();
  for (const cell of slots) counts.set(tiles[cell], (counts.get(tiles[cell]) ?? 0) + 1);
  const pairKinds: number[] = [];
  for (const [kind, count] of counts) {
    for (let i = 0; i < Math.floor(count / 2); i++) pairKinds.push(kind);
  }
  const solvable = placePairs(tiles, slots, pairKinds, random, 30);
  if (solvable) return solvable;
  const kinds = slots.map((cell) => tiles[cell]);
  let fallback = tiles;
  for (let attempt = 0; attempt < 200; attempt++) {
    const order = shuffle(kinds, random);
    fallback = tiles.slice();
    slots.forEach((cell, i) => {
      fallback[cell] = order[i];
    });
    if (findMove(fallback)) return fallback;
  }
  return fallback;
}

// 足し分を含めた秒数
export function totalSeconds(seconds: number, mistakes: number, hints: number, shuffles: number): number {
  return (
    seconds + mistakes * MISTAKE_PENALTY_SECONDS + hints * HINT_PENALTY_SECONDS + shuffles * SHUFFLE_PENALTY_SECONDS
  );
}

export function scoreFor(total: number): number {
  return Math.max(MIN_CLEAR_SCORE, BASE_SCORE - total * POINTS_PER_SECOND);
}
