// 道路わたりのコース（React 非依存）。1段ごとに地形（草地・道路・川・線路）を決める。
// 最初の FIXED_ROWS 段は全員同じ並び（やさしい順）。そのあとは、進んだ距離に応じた難しさでランダムに作る。
// 車・丸太・電車の位置は時間だけで決まる（LOOP の長さを回り続ける）ので、作ったあとに状態を持たない
import { COLS, DIFFICULTY_RAMP_ROWS, FIXED_ROWS, LOOP } from "@/app/play/[slug]/_games/roadCrossing/constants";

export type Mover = { x: number; length: number };

export type Lane =
  | { kind: "grass"; trees: boolean[]; coin: number | null }
  | { kind: "road"; dir: 1 | -1; speed: number; cars: Mover[]; coin: number | null }
  | { kind: "river"; dir: 1 | -1; speed: number; logs: Mover[] }
  | { kind: "rail"; dir: 1 | -1; period: number; offset: number };

function grass(trees: number[] = [], coin: number | null = null): Lane {
  return { kind: "grass", trees: Array.from({ length: COLS }, (_, col) => trees.includes(col)), coin };
}

function road(dir: 1 | -1, speed: number, cars: [number, number][], coin: number | null = null): Lane {
  return { kind: "road", dir, speed, cars: cars.map(([x, length]) => ({ x, length })), coin };
}

function river(dir: 1 | -1, speed: number, logs: [number, number][]): Lane {
  return { kind: "river", dir, speed, logs: logs.map(([x, length]) => ({ x, length })) };
}

// 序盤の固定コース（0 段目がスタート）。車・丸太は [LOOP の中の位置, 長さ]
export const FIXED_COURSE: Lane[] = [
  grass([0, 8]),
  grass([1]),
  grass([7]),
  grass([2, 6]),
  road(1, 1.6, [
    [0, 1],
    [6, 1],
  ]),
  grass([1, 7], 4),
  road(-1, 1.8, [
    [2, 1],
    [8, 2],
  ]),
  road(1, 2.0, [
    [0, 1],
    [5, 1],
    [10, 1],
  ]),
  grass([3]),
  grass([6, 7], 2),
  river(1, 1.0, [
    [0, 3],
    [5, 3],
    [10, 2],
  ]),
  river(-1, 1.2, [
    [1, 3],
    [7, 4],
  ]),
  grass([0, 4]),
  road(-1, 2.2, [
    [0, 2],
    [6, 1],
  ]),
  road(
    1,
    2.4,
    [
      [3, 1],
      [9, 1],
    ],
    4,
  ),
  road(-1, 2.0, [
    [1, 1],
    [7, 2],
  ]),
  grass([2, 8], 5),
  river(1, 1.3, [
    [0, 3],
    [6, 3],
  ]),
  river(-1, 1.5, [
    [2, 4],
    [9, 2],
  ]),
  river(1, 1.2, [
    [4, 3],
    [10, 3],
  ]),
  grass([5]),
  grass([1, 2], 6),
  road(1, 2.6, [
    [0, 2],
    [7, 1],
  ]),
  road(-1, 2.8, [
    [2, 1],
    [6, 1],
    [11, 1],
  ]),
  grass([7]),
  river(-1, 1.6, [
    [0, 3],
    [6, 2],
    [10, 2],
  ]),
  river(1, 1.4, [
    [3, 4],
    [9, 3],
  ]),
  grass([0, 8], 4),
  road(1, 3.0, [
    [0, 1],
    [8, 2],
  ]),
  road(-1, 2.6, [
    [4, 2],
    [10, 1],
  ]),
  road(
    1,
    2.8,
    [
      [1, 1],
      [6, 1],
    ],
    4,
  ),
  road(-1, 3.2, [
    [3, 2],
    [11, 1],
  ]),
  grass([4]),
  grass([2, 6], 4),
  river(1, 1.8, [
    [0, 3],
    [5, 2],
    [9, 3],
  ]),
  river(-1, 1.6, [
    [2, 3],
    [8, 3],
  ]),
  river(1, 2.0, [
    [1, 4],
    [8, 3],
  ]),
  river(-1, 1.8, [
    [0, 2],
    [5, 3],
    [10, 2],
  ]),
  grass([3, 5], 7),
  road(-1, 3.4, [
    [0, 2],
    [7, 2],
  ]),
  road(1, 3.0, [
    [2, 1],
    [8, 1],
  ]),
  grass([1, 7]),
  river(-1, 2.0, [
    [1, 3],
    [7, 3],
  ]),
  river(1, 2.2, [
    [3, 3],
    [9, 3],
  ]),
  grass([6], 1),
  road(1, 3.6, [
    [0, 1],
    [6, 2],
  ]),
  road(-1, 3.2, [
    [3, 1],
    [9, 2],
  ]),
  road(1, 3.4, [
    [1, 2],
    [8, 1],
  ]),
  grass([2], 6),
  grass([]),
];

// ランダムな区間の難しさ（0〜1）
export function difficultyAt(row: number): number {
  return Math.min(1, Math.max(0, (row - FIXED_ROWS) / DIFFICULTY_RAMP_ROWS));
}

function randInt(random: () => number, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function randomDir(random: () => number): 1 | -1 {
  return random() < 0.5 ? 1 : -1;
}

// LOOP の長さに、間をあけて物を並べる。1周して最初の物に戻るところの間も minGap 以上・あきすぎないようにし、
// 入りきらない長さは短い物で埋める
function placeMovers(
  random: () => number,
  length: () => number,
  gap: () => number,
  minGap: number,
  maxFillLength: number,
): Mover[] {
  const movers: Mover[] = [];
  const start = random() * 2;
  const end = start + LOOP - minGap;
  let cursor = start;
  while (true) {
    const len = length();
    if (cursor + len > end) {
      const room = Math.floor(end - cursor);
      if (room >= 1) movers.push({ x: cursor, length: Math.min(room, maxFillLength) });
      break;
    }
    movers.push({ x: cursor, length: len });
    cursor += len + gap();
  }
  return movers;
}

function randomGrass(random: () => number): Lane {
  const trees: number[] = [];
  const count = randInt(random, 0, 3);
  while (trees.length < count) {
    const col = randInt(random, 0, COLS - 1);
    if (!trees.includes(col)) trees.push(col);
  }
  const free = Array.from({ length: COLS }, (_, col) => col).filter((col) => !trees.includes(col));
  const coin = random() < 0.35 ? free[randInt(random, 0, free.length - 1)] : null;
  return grass(trees, coin);
}

function randomRoad(random: () => number, d: number): Lane {
  const cars = placeMovers(
    random,
    () => (random() < 0.3 + 0.2 * d ? 2 : 1),
    // 車の間は2マス以上あける（すき間を通れるように）
    () => 2 + randInt(random, 0, 3 - Math.round(2 * d)),
    2,
    2,
  );
  const speed = 1.6 + random() * 1.2 + 2.2 * d;
  const coin = random() < 0.12 ? randInt(random, 0, COLS - 1) : null;
  return { kind: "road", dir: randomDir(random), speed, cars, coin };
}

function randomRiver(random: () => number, d: number): Lane {
  const logs = placeMovers(
    random,
    () => randInt(random, 2, 4 - Math.round(d)),
    // 丸太の間は3マスまで（待てば必ず乗れる丸太が来る）
    () => randInt(random, 1, 2 + Math.round(d)),
    1,
    4,
  );
  const speed = 1.0 + random() * 0.8 + 1.2 * d;
  return { kind: "river", dir: randomDir(random), speed, logs };
}

function randomRail(random: () => number, d: number): Lane {
  const period = 4 + random() * 3 - 1.5 * d;
  return { kind: "rail", dir: randomDir(random), period, offset: random() * period };
}

// row 段目からのひとかたまり（同じ種類の地形が何段か続く）を作る
export function randomSegment(row: number, random: () => number): Lane[] {
  const d = difficultyAt(row);
  const pick = random();
  const lanes: Lane[] = [];
  if (pick < 0.28) {
    const count = randInt(random, 1, 2);
    for (let i = 0; i < count; i++) lanes.push(randomGrass(random));
  } else if (pick < 0.63) {
    const count = randInt(random, 1, 2 + Math.round(3 * d));
    for (let i = 0; i < count; i++) lanes.push(randomRoad(random, d));
  } else if (pick < 0.88) {
    const count = randInt(random, 1, 2 + Math.round(2 * d));
    for (let i = 0; i < count; i++) lanes.push(randomRiver(random, d));
  } else {
    const count = randInt(random, 1, d > 0.5 ? 2 : 1);
    for (let i = 0; i < count; i++) lanes.push(randomRail(random, d));
  }
  // かたまりのあとは、ひと息つける草地を1段はさむ（川・線路が続きすぎないように）
  if (lanes[0].kind !== "grass") lanes.push(randomGrass(random));
  return lanes;
}
