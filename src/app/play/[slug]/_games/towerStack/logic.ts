// タワー積みのルール（React 非依存）。y は地面から上向き。step で時間を進め、drop でブロックを落とす
import {
  BASE_WIDTH,
  BLOCK_HEIGHT,
  CAMERA_TOP_RATIO,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FLOOR_POINTS,
  GRAVITY,
  GROUND,
  MAX_PERFECT_CHAIN,
  PERFECT_BONUS,
  PERFECT_GROW,
  PERFECT_TOLERANCE,
  SPEED_MAX,
  SPEED_PER_FLOOR,
  SPEED_START,
  WIND_FREQUENCY,
  WIND_FROM,
  WIND_MAX,
  WIND_PER_FLOOR,
  WIND_START,
} from "@/app/play/[slug]/_games/towerStack/constants";

// 積んだブロック（x は左端）。index が段（0 は土台）
export type Block = { x: number; width: number };
// 左右に動いているブロック
export type MovingBlock = { x: number; width: number; dir: 1 | -1 };
// 切れて落ちていく部分
export type Piece = {
  x: number;
  y: number;
  width: number;
  floor: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
};

export type StackPhase = "ready" | "playing" | "over";

export type StackState = {
  phase: StackPhase;
  blocks: Block[];
  moving: MovingBlock;
  pieces: Piece[];
  score: number;
  // 連続 PERFECT の回数
  chain: number;
  // 風のゆれに使う時間
  time: number;
  // カメラの高さ（画面の下端の y）
  camera: number;
  // 最後に置いた時刻（time）と、PERFECT だったか（着地の弾み・光る演出に使う）
  lastDrop: { time: number; perfect: boolean } | null;
};

export type StackEvent =
  | { type: "place"; floor: number; x: number; width: number; points: number }
  | { type: "perfect"; floor: number; x: number; width: number; points: number; chain: number; grew: boolean }
  | { type: "miss"; floor: number }
  | { type: "over" };

// 段の下端の y
export function floorY(floor: number): number {
  return GROUND + floor * BLOCK_HEIGHT;
}

// 積んだ段数（土台は数えない）
export function floors(state: StackState): number {
  return state.blocks.length - 1;
}

function spawnMoving(width: number, floor: number): MovingBlock {
  // 段ごとに左右から交互に出てくる
  const dir = floor % 2 === 1 ? 1 : -1;
  return { x: dir === 1 ? -width / 2 : FIELD_WIDTH - width / 2, width, dir };
}

export function createInitialState(): StackState {
  const base: Block = { x: (FIELD_WIDTH - BASE_WIDTH) / 2, width: BASE_WIDTH };
  return {
    phase: "ready",
    blocks: [base],
    moving: spawnMoving(BASE_WIDTH, 1),
    pieces: [],
    score: 0,
    chain: 0,
    time: 0,
    camera: 0,
    lastDrop: null,
  };
}

export function start(state: StackState) {
  if (state.phase === "ready") state.phase = "playing";
}

// 動くブロックの速さ（風のゆれも入れる）
export function currentSpeed(floor: number, time: number): number {
  const base = Math.min(SPEED_MAX, SPEED_START + (floor - 1) * SPEED_PER_FLOOR);
  return base * (1 + windStrength(floor) * Math.sin(time * WIND_FREQUENCY));
}

// 風の強さ（0 は無風）
export function windStrength(floor: number): number {
  if (floor < WIND_FROM) return 0;
  return Math.min(WIND_MAX, WIND_START + (floor - WIND_FROM) * WIND_PER_FLOOR);
}

function targetCamera(state: StackState): number {
  const top = floorY(state.blocks.length) + BLOCK_HEIGHT;
  return Math.max(0, top - FIELD_HEIGHT * CAMERA_TOP_RATIO);
}

export function step(state: StackState, dt: number) {
  if (state.phase === "playing") {
    state.time += dt;
    const moving = state.moving;
    moving.x += moving.dir * currentSpeed(state.blocks.length, state.time) * dt;
    // ブロックの真ん中が画面の端に来たら折り返す
    const minX = -moving.width / 2;
    const maxX = FIELD_WIDTH - moving.width / 2;
    if (moving.x < minX) {
      moving.x = minX + (minX - moving.x);
      moving.dir = 1;
    } else if (moving.x > maxX) {
      moving.x = maxX - (moving.x - maxX);
      moving.dir = -1;
    }
  }
  for (const piece of state.pieces) {
    piece.vy -= GRAVITY * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.angle += piece.spin * dt;
  }
  state.pieces = state.pieces.filter((piece) => piece.y > state.camera - 200);
  // カメラはなめらかに追いかける
  const target = targetCamera(state);
  state.camera += (target - state.camera) * Math.min(1, dt * 6);
}

function addPiece(state: StackState, x: number, width: number, floor: number, side: number) {
  state.pieces.push({
    x,
    y: floorY(floor),
    width,
    floor,
    vx: side * 40,
    vy: 30,
    angle: 0,
    spin: side * (1.5 + Math.random()),
  });
}

// 動いているブロックを落とす
export function drop(state: StackState): StackEvent[] {
  if (state.phase !== "playing") return [];
  const floor = state.blocks.length;
  const prev = state.blocks[floor - 1];
  const moving = state.moving;
  const offset = moving.x - prev.x;

  if (Math.abs(offset) <= PERFECT_TOLERANCE) {
    state.chain += 1;
    const width = Math.min(BASE_WIDTH, moving.width + PERFECT_GROW);
    const grew = width > moving.width;
    // 幅が戻るときは、両側に半分ずつ広げる（画面の外に出ないようにする）
    const x = Math.min(FIELD_WIDTH - width, Math.max(0, prev.x - (width - moving.width) / 2));
    state.blocks.push({ x, width });
    state.lastDrop = { time: state.time, perfect: true };
    const points = FLOOR_POINTS + Math.min(state.chain, MAX_PERFECT_CHAIN) * PERFECT_BONUS;
    state.score += points;
    state.moving = spawnMoving(width, floor + 1);
    return [{ type: "perfect", floor, x, width, points, chain: state.chain, grew }];
  }

  const left = Math.max(prev.x, moving.x);
  const right = Math.min(prev.x + prev.width, moving.x + moving.width);
  const width = right - left;
  state.chain = 0;
  if (width <= 0) {
    // 全部外れた: ブロックごと落ちてゲームオーバー
    addPiece(state, moving.x, moving.width, floor, offset > 0 ? 1 : -1);
    state.phase = "over";
    return [{ type: "miss", floor }, { type: "over" }];
  }
  // はみ出した部分は切れて落ちる
  if (offset > 0) addPiece(state, right, moving.x + moving.width - right, floor, 1);
  else addPiece(state, moving.x, left - moving.x, floor, -1);
  state.blocks.push({ x: left, width });
  state.lastDrop = { time: state.time, perfect: false };
  state.score += FLOOR_POINTS;
  state.moving = spawnMoving(width, floor + 1);
  return [{ type: "place", floor, x: left, width, points: FLOOR_POINTS }];
}
