// パイプつなぎのルール（React に依存しない純粋関数）
import {
  CLEAR_BONUS,
  COLS,
  COUNTDOWN_FIRST,
  COUNTDOWN_MIN,
  COUNTDOWN_STEP,
  CROSS_BONUS,
  FLOW_FIRST_MS,
  FLOW_MIN_MS,
  FLOW_RATE,
  KIND_WEIGHTS,
  PATH_MAX,
  PATH_MIN,
  POINTS_PER_PIPE,
  ROWS,
} from "@/app/play/[slug]/_games/pipeConnect/constants";

// 向き。0: 上 / 1: 右 / 2: 下 / 3: 左（時計回り）
export type Dir = 0 | 1 | 2 | 3;
export type Kind = "straight" | "corner" | "cross";
// turns は回した回数（4で割った余りが向き）。回す演出が逆回りしないよう、4で割らずに増やし続ける
export type Pipe = { kind: Kind; turns: number };
// 盤面の外とつながるところ。side は、そのマスのどちら側が外か
export type Port = { cell: number; side: Dir };
export type Stage = { pipes: Pipe[]; inlet: Port; outlet: Port; solution: number[] };
// 水が通ったところ。from から入って to へ出る
export type Segment = { cell: number; from: Dir; to: Dir };
// 水が次のマスへ進んだ結果
export type Advance =
  | { type: "enter"; segment: Segment; points: number; crossed: boolean }
  | { type: "clear" }
  | { type: "leak"; cell: number; side: Dir };

export const CELL_COUNT = ROWS * COLS;

export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const colOf = (cell: number) => cell % COLS;
export const opposite = (dir: Dir) => ((dir + 2) % 4) as Dir;
const bit = (dir: Dir) => 1 << dir;

// 回す前（turns が 0）の口。まっすぐ: 上下 / 曲がり: 上右 / 十字: 全部
const BASE_MASK: Record<Kind, number> = { straight: 0b0101, corner: 0b0011, cross: 0b1111 };

// 管の口（ビット 0: 上 / 1: 右 / 2: 下 / 3: 左）
export function openings(pipe: Pipe): number {
  const k = ((pipe.turns % 4) + 4) % 4;
  const mask = BASE_MASK[pipe.kind];
  return ((mask << k) | (mask >> (4 - k))) & 0b1111;
}

// となりのマス。盤面の外なら -1
export function neighbor(cell: number, dir: Dir): number {
  const row = rowOf(cell) + (dir === 2 ? 1 : dir === 0 ? -1 : 0);
  const col = colOf(cell) + (dir === 1 ? 1 : dir === 3 ? -1 : 0);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return -1;
  return row * COLS + col;
}

// from から入った水が出ていく向き。その口がなければ null（漏れる）
export function exitFor(pipe: Pipe, from: Dir): Dir | null {
  const mask = openings(pipe);
  if (!(mask & bit(from))) return null;
  if (pipe.kind !== "corner") return opposite(from);
  for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
    if (d !== from && mask & bit(d)) return d;
  }
  return null;
}

// 2つの向きをつなぐ管（答えの道に置く）。turns は 0〜3
export function pipeFor(a: Dir, b: Dir): Pipe {
  const kind: Kind = a === opposite(b) ? "straight" : "corner";
  const want = bit(a) | bit(b);
  for (let turns = 0; turns < 4; turns++) {
    if (openings({ kind, turns }) === want) return { kind, turns };
  }
  throw new Error("つなげない向き");
}

// 面の数（1から）ごとの、水が出るまでの秒数と、1マスを満たす時間
export function countdownFor(stage: number): number {
  return Math.max(COUNTDOWN_MIN, COUNTDOWN_FIRST - (stage - 1) * COUNTDOWN_STEP);
}
export function flowMsFor(stage: number): number {
  return Math.max(FLOW_MIN_MS, Math.round(FLOW_FIRST_MS * FLOW_RATE ** (stage - 1)));
}
export function clearBonus(stage: number): number {
  return CLEAR_BONUS * stage;
}

// 辺の上のマスを選ぶ（side の側の辺）
function edgeCell(side: Dir, index: number): number {
  if (side === 0) return index;
  if (side === 2) return (ROWS - 1) * COLS + index;
  if (side === 3) return index * COLS;
  return index * COLS + COLS - 1;
}

const randomInt = (n: number, random: () => number) => Math.floor(random() * n);

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// start から goal まで、同じマスを通らない道をランダムに探す。長さが PATH_MIN〜PATH_MAX のものだけ
function randomPath(start: number, goal: number, random: () => number): number[] | null {
  const path = [start];
  const visited = new Set([start]);
  let budget = 4000;
  // 出口に近づく向きを先に試す割合（毎回変えて、まっすぐな道もくねくねした道も出るようにする）
  const pull = random();
  const distance = (cell: number) => Math.abs(rowOf(cell) - rowOf(goal)) + Math.abs(colOf(cell) - colOf(goal));
  const dfs = (cell: number): boolean => {
    if (--budget < 0) return false;
    if (cell === goal) return path.length >= PATH_MIN;
    if (path.length >= PATH_MAX) return false;
    const dirs = shuffle([0, 1, 2, 3] as Dir[], random);
    if (random() < pull) {
      dirs.sort((a, b) => distance(neighbor(cell, a)) - distance(neighbor(cell, b)));
    }
    for (const dir of dirs) {
      const next = neighbor(cell, dir);
      if (next < 0 || visited.has(next)) continue;
      visited.add(next);
      path.push(next);
      if (dfs(next)) return true;
      path.pop();
      visited.delete(next);
    }
    return false;
  };
  return dfs(start) ? path : null;
}

function randomKind(random: () => number): Kind {
  const r = random();
  if (r < KIND_WEIGHTS.straight) return "straight";
  if (r < KIND_WEIGHTS.straight + KIND_WEIGHTS.corner) return "corner";
  return "cross";
}

// 面を作る。入口と出口は向かい合う辺に置き、先に答えの道を作ってから、全部の管の向きをばらばらにする
export function createStage(random: () => number = Math.random): Stage {
  for (;;) {
    const inSide = randomInt(4, random) as Dir;
    const outSide = opposite(inSide);
    const size = inSide % 2 === 0 ? COLS : ROWS;
    const inlet: Port = { cell: edgeCell(inSide, randomInt(size, random)), side: inSide };
    const outlet: Port = { cell: edgeCell(outSide, randomInt(size, random)), side: outSide };
    const solution = randomPath(inlet.cell, outlet.cell, random);
    if (!solution) continue;

    const pipes: Pipe[] = Array.from({ length: CELL_COUNT }, () => ({ kind: randomKind(random), turns: 0 }));
    solution.forEach((cell, i) => {
      const from = i === 0 ? inlet.side : dirBetween(cell, solution[i - 1]);
      const to = i === solution.length - 1 ? outlet.side : dirBetween(cell, solution[i + 1]);
      pipes[cell] = pipeFor(from, to);
    });
    for (const pipe of pipes) pipe.turns = randomInt(4, random);
    // 最初から答えの道がつながっていたら、作り直す
    if (traceSolved({ pipes, inlet, outlet, solution })) continue;
    return { pipes, inlet, outlet, solution };
  }
}

// a から見て、となりの b がある向き
export function dirBetween(a: number, b: number): Dir {
  if (b === a - COLS) return 0;
  if (b === a + 1) return 1;
  if (b === a + COLS) return 2;
  return 3;
}

// 今の向きのまま水を流したら、出口まで届くか（作った面がすでに解けていないかを見る）
export function traceSolved(stage: Stage): boolean {
  let segments: Segment[] = [];
  let result = enterInlet(stage.pipes, stage.inlet);
  while (result.type === "enter") {
    segments = [...segments, result.segment];
    result = advance(stage, segments);
  }
  return result.type === "clear";
}

// 水が入口のマスに入る
export function enterInlet(pipes: Pipe[], inlet: Port): Advance {
  return enterCell(pipes, [], inlet.cell, inlet.side);
}

// 水が今のマス（segments の最後）を満たし終わった。出口に届いたか、次のマスに入るか、漏れるか
export function advance(stage: Stage, segments: Segment[]): Advance {
  const last = segments[segments.length - 1];
  if (last.cell === stage.outlet.cell && last.to === stage.outlet.side) return { type: "clear" };
  const next = neighbor(last.cell, last.to);
  if (next < 0) return { type: "leak", cell: last.cell, side: last.to };
  return enterCell(stage.pipes, segments, next, opposite(last.to));
}

function enterCell(pipes: Pipe[], segments: Segment[], cell: number, from: Dir): Advance {
  const pipe = pipes[cell];
  const to = exitFor(pipe, from);
  // 口がない・すでに水が通った（十字は同じ向きで2回目）なら、その手前で漏れる
  const before = segments.filter((segment) => segment.cell === cell);
  const sameAxis = before.some((segment) => segment.from % 2 === from % 2);
  if (to === null || (pipe.kind !== "cross" && before.length > 0) || sameAxis) {
    // 漏れるのは、水が来たマスの、このマスとの境目（入口のマスなら、入口の側）
    const prev = neighbor(cell, from);
    return prev < 0 ? { type: "leak", cell, side: from } : { type: "leak", cell: prev, side: opposite(from) };
  }
  const crossed = pipe.kind === "cross" && before.length > 0;
  return {
    type: "enter",
    segment: { cell, from, to },
    points: POINTS_PER_PIPE + (crossed ? CROSS_BONUS : 0),
    crossed,
  };
}

// 管を時計回りに 90° 回す
export function rotate(pipes: Pipe[], cell: number): Pipe[] {
  return pipes.map((pipe, i) => (i === cell ? { ...pipe, turns: pipe.turns + 1 } : pipe));
}
