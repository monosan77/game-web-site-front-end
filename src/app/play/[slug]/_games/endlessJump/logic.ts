import {
  AREA_LENGTH,
  BASE_SPEED,
  BIRD_SPEED_RATIO,
  BIRD_WARNING_DISTANCE,
  BIRD_WAVE_AMPLITUDE,
  BIRD_WAVE_LENGTH,
  COIN_POINTS,
  COYOTE_TIME,
  DOUBLE_JUMP_VELOCITY,
  FIELD_WIDTH,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_CUT,
  JUMP_VELOCITY,
  MAX_FALL_SPEED,
  MAX_SPEED,
  PLAYER_SCREEN_X,
  PLAYER_SIZE,
  SCORE_PER_METER,
  SPEED_UP_DISTANCE,
  TILE,
} from "@/app/play/[slug]/_games/endlessJump/constants";
import {
  BASE_GROUND,
  CHUNKS,
  FILLER_COLUMNS,
  INTRO_CHUNK_IDS,
  flatColumn,
  tierRange,
  type BirdKind,
  type Chunk,
  type Column,
} from "@/app/play/[slug]/_games/endlessJump/course";

const HALF = PLAYER_SIZE / 2;
// 当たり判定の物理の刻み（秒）。速く動いても地面や足場をすり抜けないようにする
const MAX_STEP = 1 / 240;
// トゲの当たり判定（マスの中での範囲）。見た目より少し小さくして、かすっただけでは当たらないようにする
const SPIKE_LEFT = 10;
const SPIKE_RIGHT = 30;
const SPIKE_HEIGHT = 20;
const PLAYER_HIT_MARGIN = 4;
// 穴に落ちてミスになる高さ
const FALL_LIMIT = -PLAYER_SIZE * 2;
// 鳥の当たり判定（中心からの幅・高さ）。見た目より少し小さくする
const BIRD_HALF_WIDTH = 13;
const BIRD_HALF_HEIGHT = 8;
// 鳥が飛び始めるときの、キャラとすれ違う位置までの距離。鳥がちょうど画面の右端の外（予告の距離）に出てくるように決める
const BIRD_LEAD = (FIELD_WIDTH + BIRD_WARNING_DISTANCE - PLAYER_SCREEN_X) / (1 + BIRD_SPEED_RATIO);

export type MissCause = "spike" | "pit" | "wall" | "bird";

// 飛んでいる鳥。meetX はキャラとすれ違う位置（区間に描いた列の中央）で、そこでちょうど baseY の高さを通る
export type Bird = { key: string; kind: BirdKind; x: number; y: number; baseY: number; meetX: number };

// 座標は y が上向き（0 が画面の一番下）。キャラの x は中心、y は足元
export type RunnerState = {
  columns: Column[];
  lastChunkId: string | null;
  introIndex: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  // 着地してから使ったジャンプの回数（2 で二段ジャンプまで使い切り）
  jumpsUsed: number;
  coyote: number;
  buffer: number;
  holding: boolean;
  coins: number;
  // 取ったコイン（"列:段"）。毎フレームの複製を避けるため、update はこの Set を書き換える
  takenCoins: Set<string>;
  birds: Bird[];
  // 鳥を飛ばし始めるかを次に調べる列
  birdCursor: number;
  started: boolean;
  over: boolean;
  cause: MissCause | null;
};

export type RunnerEvent =
  | { type: "jump"; double: boolean }
  | { type: "land"; impact: number }
  | { type: "coin"; x: number; y: number }
  | { type: "area"; area: number }
  | { type: "miss"; cause: MissCause };

export type UpdateResult = { state: RunnerState; events: RunnerEvent[] };

const START_X = PLAYER_SCREEN_X;

export function distanceOf(state: RunnerState): number {
  return Math.max(0, (state.x - START_X) / TILE);
}

export function scoreOf(state: RunnerState): number {
  return Math.floor(distanceOf(state)) * SCORE_PER_METER + state.coins * COIN_POINTS;
}

export function areaOf(distance: number): number {
  return Math.floor(distance / AREA_LENGTH);
}

export function speedAt(distance: number): number {
  return BASE_SPEED + (MAX_SPEED - BASE_SPEED) * Math.min(1, distance / SPEED_UP_DISTANCE);
}

function chunkById(id: string): Chunk {
  return CHUNKS.find((c) => c.id === id)!;
}

// 次の区間を選ぶ。序盤は決まった順番、そのあとは距離に応じた難しさから、直前と違う区間をランダムに選ぶ
function nextChunk(state: RunnerState, random: () => number): Chunk {
  if (state.introIndex < INTRO_CHUNK_IDS.length) {
    return chunkById(INTRO_CHUNK_IDS[state.introIndex]);
  }
  const distance = (state.columns.length * TILE - START_X) / TILE;
  const [min, max] = tierRange(distance);
  const pool = CHUNKS.filter((c) => c.tier >= min && c.tier <= max && c.id !== state.lastChunkId);
  return pool[Math.floor(random() * pool.length)];
}

// キャラの前方に画面1.5枚ぶん以上のコースがあるように、区間を継ぎ足す
function ensureCourse(state: RunnerState, random: () => number) {
  while (state.columns.length * TILE < state.x + FIELD_WIDTH * 1.5) {
    const chunk = nextChunk(state, random);
    if (state.introIndex < INTRO_CHUNK_IDS.length) state.introIndex++;
    state.lastChunkId = chunk.id;
    state.columns.push(...chunk.columns, ...Array.from({ length: FILLER_COLUMNS }, flatColumn));
  }
}

export function createInitialState(random: () => number = Math.random): RunnerState {
  const state: RunnerState = {
    columns: [],
    lastChunkId: null,
    introIndex: 0,
    x: START_X,
    y: BASE_GROUND * TILE,
    vy: 0,
    grounded: true,
    jumpsUsed: 0,
    coyote: 0,
    buffer: 0,
    holding: false,
    coins: 0,
    takenCoins: new Set(),
    birds: [],
    birdCursor: 0,
    started: false,
    over: false,
    cause: null,
  };
  ensureCourse(state, random);
  return state;
}

export function columnAt(state: RunnerState, col: number): Column {
  return state.columns[col] ?? flatColumn();
}

function groundTop(column: Column): number {
  return column.ground > 0 ? column.ground * TILE : -Infinity;
}

function jump(state: RunnerState, velocity: number, events: RunnerEvent[], double: boolean) {
  state.vy = velocity;
  state.grounded = false;
  state.coyote = 0;
  state.buffer = 0;
  // 押していない（先行入力で跳んだが、もう離している）なら、低いジャンプにする
  if (!state.holding) state.vy *= JUMP_CUT;
  events.push({ type: "jump", double });
}

// ボタンを押した。最初の1回でスタートする
export function pressJump(state: RunnerState): UpdateResult {
  if (state.over) return { state, events: [] };
  const next = { ...state, holding: true, started: true };
  const events: RunnerEvent[] = [];
  if (next.grounded || next.coyote > 0) {
    next.jumpsUsed = 1;
    jump(next, JUMP_VELOCITY, events, false);
  } else if (next.jumpsUsed < 2) {
    // 跳ばずに足場から落ちたときも、空中で1回は跳べる
    next.jumpsUsed = 2;
    jump(next, DOUBLE_JUMP_VELOCITY, events, true);
  } else {
    next.buffer = JUMP_BUFFER;
  }
  return { state: next, events };
}

// ボタンを離した。上昇中なら勢いを弱めて、低いジャンプにする
export function releaseJump(state: RunnerState): RunnerState {
  const next = { ...state, holding: false };
  if (next.vy > 0) next.vy *= JUMP_CUT;
  return next;
}

function miss(state: RunnerState, cause: MissCause, events: RunnerEvent[]) {
  state.over = true;
  state.cause = cause;
  events.push({ type: "miss", cause });
}

function birdY(kind: BirdKind, baseY: number, x: number, meetX: number): number {
  if (kind === "straight") return baseY;
  return baseY + BIRD_WAVE_AMPLITUDE * Math.sin(((meetX - x) / BIRD_WAVE_LENGTH) * Math.PI * 2);
}

// 鳥を飛ばし始め、動かす。鳥の速さをキャラの速さに比例させているので、どの速さでも meetX でちょうどすれ違う
function moveBirds(state: RunnerState, dt: number, speed: number) {
  while (state.birdCursor < state.columns.length && (state.birdCursor + 0.5) * TILE - BIRD_LEAD <= state.x) {
    const col = state.birdCursor;
    const meetX = (col + 0.5) * TILE;
    for (const { row, kind } of state.columns[col].birds) {
      const baseY = row * TILE + TILE / 2;
      // 飛び始めが少し遅れても、すれ違う位置がずれないように置く
      const x = meetX + BIRD_SPEED_RATIO * (meetX - state.x);
      state.birds = [...state.birds, { key: `${col}:${row}`, kind, x, y: birdY(kind, baseY, x, meetX), baseY, meetX }];
    }
    state.birdCursor++;
  }
  if (state.birds.length === 0) return;
  state.birds = state.birds
    .map((bird) => {
      const x = bird.x - BIRD_SPEED_RATIO * speed * dt;
      return { ...bird, x, y: birdY(bird.kind, bird.baseY, x, bird.meetX) };
    })
    .filter((bird) => bird.x > state.x - FIELD_WIDTH);
}

function step(state: RunnerState, dt: number, speed: number, events: RunnerEvent[]) {
  state.coyote = Math.max(0, state.coyote - dt);
  state.buffer = Math.max(0, state.buffer - dt);
  moveBirds(state, dt, speed);

  // 横: 前の列の地面が足元より高ければ、壁にぶつかった
  const nextX = state.x + speed * dt;
  const frontCol = Math.floor((nextX + HALF) / TILE);
  if (groundTop(columnAt(state, frontCol)) > state.y + 0.5) {
    state.x = frontCol * TILE - HALF;
    miss(state, "wall", events);
    return;
  }
  state.x = nextX;

  // 縦: 重力で落とし、地面か足場（落ちているときだけ）に着地する
  state.vy = Math.max(state.vy - GRAVITY * dt, -MAX_FALL_SPEED);
  const nextY = state.y + state.vy * dt;
  const leftCol = Math.floor((state.x - HALF + 1) / TILE);
  const rightCol = Math.floor((state.x + HALF - 1) / TILE);
  let support = -Infinity;
  for (let col = leftCol; col <= rightCol; col++) {
    const column = columnAt(state, col);
    support = Math.max(support, groundTop(column));
    if (state.vy <= 0) {
      for (const row of column.platforms) {
        const top = (row + 1) * TILE;
        if (state.y >= top - 0.5 && nextY <= top) support = Math.max(support, top);
      }
    }
  }
  if (state.vy <= 0 && nextY <= support) {
    const impact = -state.vy;
    state.y = support;
    state.vy = 0;
    if (!state.grounded) {
      state.grounded = true;
      state.jumpsUsed = 0;
      events.push({ type: "land", impact });
      if (state.buffer > 0) {
        state.jumpsUsed = 1;
        jump(state, JUMP_VELOCITY, events, false);
      }
    }
  } else {
    if (state.grounded) state.coyote = COYOTE_TIME;
    state.grounded = false;
    state.y = nextY;
  }
  if (state.y < FALL_LIMIT) {
    miss(state, "pit", events);
    return;
  }

  // 鳥・トゲ・コイン
  const left = state.x - HALF + PLAYER_HIT_MARGIN;
  const right = state.x + HALF - PLAYER_HIT_MARGIN;
  const bottom = state.y + 2;
  const top = state.y + PLAYER_SIZE - PLAYER_HIT_MARGIN;
  for (const bird of state.birds) {
    if (
      right > bird.x - BIRD_HALF_WIDTH &&
      left < bird.x + BIRD_HALF_WIDTH &&
      top > bird.y - BIRD_HALF_HEIGHT &&
      bottom < bird.y + BIRD_HALF_HEIGHT
    ) {
      miss(state, "bird", events);
      return;
    }
  }
  for (let col = leftCol - 1; col <= rightCol + 1; col++) {
    const column = columnAt(state, col);
    const colX = col * TILE;
    for (const row of column.spikes) {
      const spikeBottom = row * TILE;
      if (
        right > colX + SPIKE_LEFT &&
        left < colX + SPIKE_RIGHT &&
        top > spikeBottom &&
        bottom < spikeBottom + SPIKE_HEIGHT
      ) {
        miss(state, "spike", events);
        return;
      }
    }
    for (const row of column.coins) {
      const key = `${col}:${row}`;
      if (state.takenCoins.has(key)) continue;
      const cx = colX + TILE / 2;
      const cy = row * TILE + TILE / 2;
      if (Math.abs(cx - state.x) < HALF + 10 && Math.abs(cy - (state.y + HALF)) < HALF + 10) {
        state.takenCoins.add(key);
        state.coins++;
        events.push({ type: "coin", x: cx, y: cy });
      }
    }
  }
}

// 時間を dt 秒進める。fixedSpeed はテスト用（距離によらず一定の速さで走らせる）
export function update(
  state: RunnerState,
  dt: number,
  random: () => number = Math.random,
  fixedSpeed?: number,
): UpdateResult {
  if (!state.started || state.over) return { state, events: [] };
  const next = { ...state };
  const events: RunnerEvent[] = [];
  const areaBefore = areaOf(distanceOf(next));
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
  for (let i = 0; i < steps && !next.over; i++) {
    step(next, dt / steps, fixedSpeed ?? speedAt(distanceOf(next)), events);
  }
  ensureCourse(next, random);
  const areaAfter = areaOf(distanceOf(next));
  if (areaAfter > areaBefore) events.push({ type: "area", area: areaAfter });
  return { state: next, events };
}
