// ひとふで書きのゲームロジック（React 非依存の純粋関数。乱数は引数で差し替えられる）
import {
  CELL_POINTS,
  GENERATE_ATTEMPTS,
  SEARCH_BUDGET,
  TIME_BONUS_PER_SECOND,
} from "@/app/play/[slug]/_games/oneStroke/constants";
import type { StageDef } from "@/app/play/[slug]/_games/oneStroke/stages";

export type Puzzle = {
  rows: number;
  cols: number;
  // マスの番号（row * cols + col）ごとの壁
  walls: boolean[];
  start: number;
  // 壁以外のマスの数（線がこの数のマスを通ったらクリア）
  openCount: number;
  // 盤面を作ったときに見つけた答えの1つ（正解はほかにもありうる）
  solution: number[];
};

type Random = () => number;

function neighbors(index: number, rows: number, cols: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const result: number[] = [];
  if (row > 0) result.push(index - cols);
  if (row < rows - 1) result.push(index + cols);
  if (col > 0) result.push(index - 1);
  if (col < cols - 1) result.push(index + 1);
  return result;
}

export function isAdjacent(a: number, b: number, cols: number): boolean {
  const dr = Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
  const dc = Math.abs((a % cols) - (b % cols));
  return dr + dc === 1;
}

function isConnected(walls: boolean[], rows: number, cols: number): boolean {
  const first = walls.indexOf(false);
  const seen = new Set([first]);
  const queue = [first];
  while (queue.length > 0) {
    const current = queue.pop()!;
    for (const next of neighbors(current, rows, cols)) {
      if (!walls[next] && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen.size === walls.filter((wall) => !wall).length;
}

// start から壁以外のすべてのマスを1回ずつ通る道を探す。調べる道が budget を超えたらあきらめて null
export function findPath(
  rows: number,
  cols: number,
  walls: boolean[],
  start: number,
  random: Random = Math.random,
  budget = SEARCH_BUDGET,
): number[] | null {
  const total = walls.filter((wall) => !wall).length;
  const visited = walls.map(() => false);
  const path = [start];
  visited[start] = true;
  let steps = 0;

  const freeNeighbors = (index: number) =>
    neighbors(index, rows, cols).filter((next) => !walls[next] && !visited[next]);

  // まだ通っていないマスのうち、もう入れない（行き止まりの）マスがあれば、この道では全部を通れない
  function hopeless(end: number): boolean {
    let deadEnds = 0;
    for (let i = 0; i < walls.length; i++) {
      if (walls[i] || visited[i] || isAdjacent(i, end, cols)) continue;
      const free = freeNeighbors(i).length;
      // 入口がない
      if (free === 0) return true;
      // 入口が1つしかないマスは道の終わりにしかなれないので、2つ以上あったら無理
      if (free === 1 && ++deadEnds > 1) return true;
    }
    return false;
  }

  function search(): boolean {
    if (path.length === total) return true;
    if (++steps > budget) return false;
    const end = path[path.length - 1];
    // 行ける先が少ないマスから試す（全部を通る道が見つかりやすい）。同じならランダム
    const options = freeNeighbors(end)
      .map((next) => ({ next, degree: freeNeighbors(next).length, order: random() }))
      .sort((a, b) => a.degree - b.degree || a.order - b.order);
    for (const { next } of options) {
      visited[next] = true;
      path.push(next);
      if (!hopeless(next) && search()) return true;
      path.pop();
      visited[next] = false;
      if (steps > budget) return false;
    }
    return false;
  }

  return search() ? [...path] : null;
}

// 壁のない盤面を往復する道（盤面づくりがうまくいかなかったときの予備）
function zigzagPuzzle(rows: number, cols: number): Puzzle {
  const solution = Array.from({ length: rows * cols }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 === 0 ? i % cols : cols - 1 - (i % cols);
    return row * cols + col;
  });
  return { rows, cols, walls: Array(rows * cols).fill(false), start: 0, openCount: rows * cols, solution };
}

// ステージの盤面を作る。壁をランダムに置き、全部を通る道が見つかったものだけを使う（必ず解ける）
export function generatePuzzle(def: StageDef, random: Random = Math.random): Puzzle {
  const { rows, cols, minWalls, maxWalls } = def;
  const size = rows * cols;
  for (let attempt = 0; attempt < GENERATE_ATTEMPTS; attempt++) {
    const wallCount = minWalls + Math.floor(random() * (maxWalls - minWalls + 1));
    const walls: boolean[] = Array(size).fill(false);
    let placed = 0;
    while (placed < wallCount) {
      const index = Math.floor(random() * size);
      if (!walls[index]) {
        walls[index] = true;
        placed++;
      }
    }
    if (!isConnected(walls, rows, cols)) continue;

    // 市松模様に塗ると、道は2色を交互に通る。色の数が2つ以上違えば解けず、1つ違えば多い色から始めるしかない
    const open = walls.flatMap((wall, i) => (wall ? [] : [i]));
    const dark = open.filter((i) => (Math.floor(i / cols) + (i % cols)) % 2 === 0);
    const light = open.filter((i) => (Math.floor(i / cols) + (i % cols)) % 2 === 1);
    if (Math.abs(dark.length - light.length) > 1) continue;
    const starts = dark.length > light.length ? dark : light.length > dark.length ? light : open;

    const start = starts[Math.floor(random() * starts.length)];
    const solution = findPath(rows, cols, walls, start, random);
    if (solution) {
      return { rows, cols, walls, start, openCount: open.length, solution };
    }
  }
  return zigzagPuzzle(rows, cols);
}

// 線の先を cell に動かす。1つ前のマスなら戻る（線を消す）、となりの空いたマスなら伸ばす。どちらでもなければ null
export function moveTo(puzzle: Puzzle, path: number[], cell: number): number[] | null {
  if (path.length >= 2 && cell === path[path.length - 2]) {
    return path.slice(0, -1);
  }
  const end = path[path.length - 1];
  if (!puzzle.walls[cell] && !path.includes(cell) && isAdjacent(end, cell, puzzle.cols)) {
    return [...path, cell];
  }
  return null;
}

// なぞり始めたマス。線の上なら、そこまで線を残して続きを引く。線の先のとなりなら伸ばす。
// 続けてなぞれるなら新しい線を、なぞれないマスなら null を返す
export function pressAt(puzzle: Puzzle, path: number[], cell: number): number[] | null {
  const index = path.indexOf(cell);
  if (index >= 0) {
    return path.slice(0, index + 1);
  }
  return moveTo(puzzle, path, cell);
}

export function isComplete(puzzle: Puzzle, path: number[]): boolean {
  return path.length === puzzle.openCount;
}

export function clearPoints(puzzle: Puzzle): number {
  return puzzle.openCount * CELL_POINTS;
}

export function timeBonus(remainingMs: number): number {
  return Math.ceil(Math.max(0, remainingMs) / 1000) * TIME_BONUS_PER_SECOND;
}
