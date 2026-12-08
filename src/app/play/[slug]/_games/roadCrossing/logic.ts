// 道路わたりのルール（React 非依存）。座標はマス単位（列の中心が 0〜COLS-1、段は前へ進むほど大きい）。
// 乱数は状態の種（seed）から進め、同じ種なら同じコースになる（テスト・シミュレーションのため）
import type { Direction } from "@/app/play/[slug]/_games/types";
import {
  CAMERA_FOLLOW,
  COIN_POINTS,
  COLS,
  FIXED_ROWS,
  HOP_TIME,
  LEFT_BEHIND_MARGIN,
  LOG_GRACE,
  LOOP,
  MAX_QUEUED,
  PLAYER_HALF_WIDTH,
  PLAYER_SCREEN_ROW,
  PUSH_SPEED_MAX,
  PUSH_SPEED_RAMP_ROWS,
  PUSH_SPEED_START,
  ROW_POINTS,
  STEP,
  SWEPT_MARGIN,
  TRAIN_LENGTH,
  TRAIN_SPEED,
  TRAIN_WARNING,
  VIEW_ROWS,
} from "@/app/play/[slug]/_games/roadCrossing/constants";
import { FIXED_COURSE, randomSegment, type Lane, type Mover } from "@/app/play/[slug]/_games/roadCrossing/course";

export type CrossingPhase = "ready" | "running" | "dying" | "over";

export type DeathCause = "car" | "train" | "water" | "swept" | "behind";

export type Hop = { fromX: number; fromRow: number; toX: number; toRow: number; time: number };

export type CrossingState = {
  lanes: Lane[];
  // キャラの位置（x は列。川の上では丸太と一緒に流れるので小数になる）
  x: number;
  row: number;
  facing: Direction;
  hop: Hop | null;
  queue: Direction[];
  // いちばん遠くまで進んだ段・取ったコインの数
  maxRow: number;
  coins: number;
  // 取ったコインの場所（"段,列"）
  taken: Set<string>;
  score: number;
  // 画面の下の端の段（小数）
  camera: number;
  time: number;
  phase: CrossingPhase;
  cause: DeathCause | null;
  // 倒れてから終わりにするまでの時間
  dyingTime: number;
  seed: number;
};

export type CrossingEvent =
  | { type: "hop" }
  | { type: "blocked" }
  | { type: "coin"; x: number; row: number }
  | { type: "advance"; points: number }
  | { type: "bell" }
  | { type: "die"; cause: DeathCause; x: number; row: number }
  | { type: "over" };

// 倒れる演出を見せてから終わりにするまで（秒）
const DYING_TIME = 0.6;

// ---- 乱数（mulberry32） ----

function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- コース ----

// row 段目まで地形を用意する
export function ensureLanes(state: CrossingState, row: number) {
  while (state.lanes.length <= row) {
    const next = state.lanes.length;
    if (next < FIXED_ROWS) {
      state.lanes.push(FIXED_COURSE[next]);
    } else {
      state.lanes.push(...randomSegment(next, () => nextRandom(state)));
    }
  }
}

export function laneAt(state: CrossingState, row: number): Lane {
  ensureLanes(state, row);
  return state.lanes[row];
}

function mod(value: number, n: number): number {
  return ((value % n) + n) % n;
}

// 車・丸太の左の端の列（時刻 t）。LOOP の長さで繰り返し並んでいるので、左右に1周ずらした分も返す
export function moverLefts(mover: Mover, dir: 1 | -1, speed: number, t: number): number[] {
  const left = mod(mover.x + dir * speed * t, LOOP) - 2;
  return [left - LOOP, left, left + LOOP];
}

// 物が x の位置（幅 ±half）にかかっているか。物は左の端の列から length マスを占める
function covers(left: number, length: number, x: number, half: number): boolean {
  return x + half > left - 0.5 && x - half < left + length - 0.5;
}

// 電車がいる範囲（列。左の端と右の端）。いなければ null
export function trainSpan(lane: Extract<Lane, { kind: "rail" }>, t: number): { left: number; right: number } | null {
  const cycle = mod(t + lane.offset, lane.period);
  // 進む向きに沿った、電車の後ろの端の位置
  const tail = cycle * TRAIN_SPEED - TRAIN_LENGTH - 1;
  if (tail > COLS + 1) return null;
  const from = tail - 0.5;
  const to = tail + TRAIN_LENGTH - 0.5;
  return lane.dir === 1 ? { left: from, right: to } : { left: COLS - 1 - to, right: COLS - 1 - from };
}

// 警告ランプが点いているか（電車が来る少し前から、通り過ぎるまで）
export function isTrainWarning(lane: Extract<Lane, { kind: "rail" }>, t: number): boolean {
  const cycle = mod(t + lane.offset, lane.period);
  return cycle >= lane.period - TRAIN_WARNING || trainSpan(lane, t) !== null;
}

// 丸太の上にいるか
function logUnder(lane: Extract<Lane, { kind: "river" }>, x: number, t: number): boolean {
  return lane.logs.some((log) =>
    moverLefts(log, lane.dir, lane.speed, t).some((left) => covers(left, log.length, x, -LOG_GRACE)),
  );
}

function hitByCar(lane: Extract<Lane, { kind: "road" }>, x: number, t: number): boolean {
  return lane.cars.some((car) =>
    moverLefts(car, lane.dir, lane.speed, t).some((left) => covers(left, car.length, x, PLAYER_HALF_WIDTH)),
  );
}

function hitByTrain(lane: Extract<Lane, { kind: "rail" }>, x: number, t: number): boolean {
  const span = trainSpan(lane, t);
  return span !== null && x + PLAYER_HALF_WIDTH > span.left && x - PLAYER_HALF_WIDTH < span.right;
}

// ---- 状態 ----

export function createInitialState(seed = Math.floor(Math.random() * 2 ** 31)): CrossingState {
  const state: CrossingState = {
    lanes: [],
    x: Math.floor(COLS / 2),
    row: 0,
    facing: "up",
    hop: null,
    queue: [],
    maxRow: 0,
    coins: 0,
    taken: new Set(),
    score: 0,
    camera: -PLAYER_SCREEN_ROW,
    time: 0,
    phase: "ready",
    cause: null,
    dyingTime: 0,
    seed,
  };
  ensureLanes(state, VIEW_ROWS + 8);
  return state;
}

export function pushSpeedAt(row: number): number {
  const t = Math.min(1, row / PUSH_SPEED_RAMP_ROWS);
  return PUSH_SPEED_START + (PUSH_SPEED_MAX - PUSH_SPEED_START) * t;
}

// 方向の入力。跳ねている間は覚えておき、着いたら続けて動く
export function input(state: CrossingState, direction: Direction): CrossingEvent[] {
  if (state.phase === "dying" || state.phase === "over") return [];
  if (state.phase === "ready") state.phase = "running";
  if (state.hop) {
    if (state.queue.length < MAX_QUEUED) state.queue.push(direction);
    return [];
  }
  return startHop(state, direction);
}

function isTree(state: CrossingState, row: number, col: number): boolean {
  const lane = laneAt(state, row);
  return lane.kind === "grass" && lane.trees[col] === true;
}

function startHop(state: CrossingState, direction: Direction): CrossingEvent[] {
  state.facing = direction;
  const dRow = direction === "up" ? 1 : direction === "down" ? -1 : 0;
  const dCol = direction === "right" ? 1 : direction === "left" ? -1 : 0;
  const toRow = state.row + dRow;
  const toLane = laneAt(state, toRow);
  let toX = state.x + dCol;
  // 陸へ跳ぶときは、マスの真ん中にそろえる（川から川へは、流れた位置のまま）
  if (toLane.kind !== "river") toX = Math.round(toX);
  const col = Math.round(toX);
  const blocked =
    toX < -0.5 ||
    toX > COLS - 0.5 ||
    // 画面の下の外へは戻れない
    toRow + 1 - LEFT_BEHIND_MARGIN < state.camera ||
    toRow < 0 ||
    (toLane.kind === "grass" && isTree(state, toRow, Math.min(COLS - 1, Math.max(0, col))));
  if (blocked) return [{ type: "blocked" }];
  state.hop = { fromX: state.x, fromRow: state.row, toX, toRow, time: 0 };
  return [{ type: "hop" }];
}

function land(state: CrossingState): CrossingEvent[] {
  const hop = state.hop!;
  state.hop = null;
  state.x = hop.toX;
  state.row = hop.toRow;
  const events: CrossingEvent[] = [];
  if (state.row > state.maxRow) {
    const points = (state.row - state.maxRow) * ROW_POINTS;
    state.maxRow = state.row;
    state.score += points;
    events.push({ type: "advance", points });
  }
  const lane = laneAt(state, state.row);
  const col = Math.round(state.x);
  const key = `${state.row},${col}`;
  if ((lane.kind === "grass" || lane.kind === "road") && lane.coin === col && !state.taken.has(key)) {
    state.taken.add(key);
    state.coins += 1;
    state.score += COIN_POINTS;
    events.push({ type: "coin", x: col, row: state.row });
  }
  return events;
}

function die(state: CrossingState, cause: DeathCause): CrossingEvent[] {
  state.phase = "dying";
  state.cause = cause;
  state.dyingTime = 0;
  state.queue = [];
  return [{ type: "die", cause, x: state.x, row: state.row }];
}

// 今の位置で、やられていないか
function checkDanger(state: CrossingState): DeathCause | null {
  const lane = laneAt(state, state.row);
  if (lane.kind === "road" && hitByCar(lane, state.x, state.time)) return "car";
  if (lane.kind === "rail" && hitByTrain(lane, state.x, state.time)) return "train";
  if (lane.kind === "river") {
    if (state.x < -SWEPT_MARGIN || state.x > COLS - 1 + SWEPT_MARGIN) return "swept";
    if (!logUnder(lane, state.x, state.time)) return "water";
  }
  if (state.row + 1 - LEFT_BEHIND_MARGIN < state.camera) return "behind";
  return null;
}

// 時間を STEP だけ進める
export function step(state: CrossingState): CrossingEvent[] {
  const events: CrossingEvent[] = [];
  if (state.phase === "over") return events;
  const previousTime = state.time;
  state.time += STEP;

  if (state.phase === "dying") {
    state.dyingTime += STEP;
    if (state.dyingTime >= DYING_TIME) {
      state.phase = "over";
      events.push({ type: "over" });
    }
    return events;
  }

  // 見えている線路で、警告ランプが点いた瞬間に鐘を鳴らす
  const firstRow = Math.max(0, Math.floor(state.camera));
  for (let row = firstRow; row <= state.camera + VIEW_ROWS; row++) {
    const lane = laneAt(state, row);
    if (lane.kind === "rail" && isTrainWarning(lane, state.time) && !isTrainWarning(lane, previousTime)) {
      events.push({ type: "bell" });
      break;
    }
  }

  if (state.phase === "ready") return events;

  // 川の上では、丸太と一緒に流れる（跳ねている間は流れない）
  const lane = laneAt(state, state.row);
  if (!state.hop && lane.kind === "river") state.x += lane.dir * lane.speed * STEP;

  if (state.hop) {
    state.hop.time += STEP;
    if (state.hop.time >= HOP_TIME) {
      events.push(...land(state));
      const next = state.queue.shift();
      const cause = checkDanger(state);
      if (cause) return [...events, ...die(state, cause)];
      if (next) events.push(...startHop(state, next));
    }
  }

  // 画面: キャラに追いつく。動き始めたら、少しずつ自動で進む
  const target = state.row - PLAYER_SCREEN_ROW;
  if (target > state.camera) state.camera += (target - state.camera) * Math.min(1, CAMERA_FOLLOW * STEP);
  state.camera += pushSpeedAt(state.maxRow) * STEP;
  ensureLanes(state, Math.ceil(state.camera) + VIEW_ROWS + 4);

  if (!state.hop) {
    const cause = checkDanger(state);
    if (cause) return [...events, ...die(state, cause)];
  }
  return events;
}
