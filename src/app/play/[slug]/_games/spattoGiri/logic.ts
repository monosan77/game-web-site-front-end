// スパッと斬りのルール（React 非依存）。座標は画面の左上が原点で、y は下向き。
// step で時間を進め、slice で指がなぞった線分を渡して切る
import {
  APEX_MAX,
  APEX_MIN,
  BOMB_FROM,
  BOMB_RADIUS,
  BOMB_RATE_MAX,
  BOMB_RATE_START,
  COMBO_BONUS,
  COMBO_MIN,
  COMBO_WINDOW,
  DIFFICULTY_SECONDS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GRAVITY,
  ITEM_RADIUS,
  LIVES,
  MIN_SLICE_SPEED,
  POINTS_PER_CUT,
  SPEED_MAX,
  SPEED_UP_SECONDS,
  WAVE_COUNT_MAX,
  WAVE_COUNT_START,
  WAVE_INTERVAL_MIN,
  WAVE_INTERVAL_START,
  WAVE_STAGGER,
} from "@/app/play/[slug]/_games/spattoGiri/constants";

// 野菜の種類の数（見た目は draw.ts で種類ごとに描く）
export const VEGGIE_KINDS = 5;

// 野菜（0〜VEGGIE_KINDS-1）か爆弾
export type ItemKind = number | "bomb";

export type Item = {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
};

// 切られて飛んでいく半分。side は切り口のどちら側か
export type Half = {
  kind: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
  // 切り口の向き（ラジアン）
  cut: number;
  side: 1 | -1;
};

export type SlicePhase = "ready" | "playing" | "over";

export type SliceState = {
  phase: SlicePhase;
  // 遊び始めてからの時間
  time: number;
  // 次に投げ上げる時刻
  nextWave: number;
  // 投げ上げる順番を待っている物（at の時刻に出る）
  queue: { at: number; item: Item }[];
  items: Item[];
  halves: Half[];
  lives: number;
  score: number;
  // 切った数
  cuts: number;
  // 続けて切っている数と、最後に切った時刻・場所
  combo: { count: number; last: number; x: number; y: number };
  seed: number;
  nextId: number;
};

export type SliceEvent =
  | { type: "cut"; x: number; y: number; kind: number; angle: number }
  | { type: "combo"; x: number; y: number; count: number; bonus: number }
  | { type: "drop"; x: number }
  | { type: "bomb"; x: number; y: number }
  | { type: "over" };

// 乱数（mulberry32）。状態に種を持たせ、同じ種から同じ流れを再現できるようにする
export function random(state: SliceState): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function between(state: SliceState, min: number, max: number): number {
  return min + random(state) * (max - min);
}

export function createInitialState(seed: number = Math.floor(Math.random() * 2 ** 31)): SliceState {
  return {
    phase: "ready",
    time: 0,
    nextWave: 0.5,
    queue: [],
    items: [],
    halves: [],
    lives: LIVES,
    score: 0,
    cuts: 0,
    combo: { count: 0, last: 0, x: 0, y: 0 },
    seed,
    nextId: 1,
  };
}

export function start(state: SliceState) {
  if (state.phase === "ready") state.phase = "playing";
}

// 難しさの進み具合（0〜1）
export function difficulty(time: number): number {
  return Math.min(1, time / DIFFICULTY_SECONDS);
}

// 動きの速さの倍率
export function speedAt(time: number): number {
  return 1 + (SPEED_MAX - 1) * Math.min(1, time / SPEED_UP_SECONDS);
}

// 下から投げ上げる物を1つ作る。届く高さと、落ちてくる位置をランダムに決める
function launch(state: SliceState, kind: ItemKind): Item {
  const r = kind === "bomb" ? BOMB_RADIUS : ITEM_RADIUS;
  const margin = 40;
  const x0 = between(state, margin, FIELD_WIDTH - margin);
  // 落ちてくる位置は、まん中寄り（投げた位置と、画面のまん中の間）
  const x1 = (between(state, margin, FIELD_WIDTH - margin) + FIELD_WIDTH / 2) / 2;
  const y0 = FIELD_HEIGHT + r;
  const apex = between(state, APEX_MIN, APEX_MAX);
  const vy = -Math.sqrt(2 * GRAVITY * (y0 - apex));
  // 上がって下りてくるまでの時間
  const flight = (2 * -vy) / GRAVITY;
  return {
    id: state.nextId++,
    kind,
    x: x0,
    y: y0,
    vx: (x1 - x0) / flight,
    vy,
    r,
    angle: between(state, 0, Math.PI * 2),
    spin: between(state, -4, 4),
  };
}

// 1回分を投げ上げる順番に入れる
function queueWave(state: SliceState) {
  const level = difficulty(state.time);
  const most = Math.round(WAVE_COUNT_START + (WAVE_COUNT_MAX - WAVE_COUNT_START) * level);
  const count = 1 + Math.floor(random(state) * most);
  const bombRate = state.time < BOMB_FROM ? 0 : BOMB_RATE_START + (BOMB_RATE_MAX - BOMB_RATE_START) * level;
  const kinds: ItemKind[] = [];
  for (let i = 0; i < count; i++) {
    kinds.push(random(state) < bombRate ? "bomb" : Math.floor(random(state) * VEGGIE_KINDS));
  }
  // 爆弾だけの回にはしない
  if (!kinds.some((kind) => kind !== "bomb")) kinds[0] = Math.floor(random(state) * VEGGIE_KINDS);
  kinds.forEach((kind, i) => {
    state.queue.push({ at: state.time + i * WAVE_STAGGER, item: launch(state, kind) });
  });
  state.nextWave = state.time + WAVE_INTERVAL_START + (WAVE_INTERVAL_MIN - WAVE_INTERVAL_START) * level;
}

function loseLife(state: SliceState, events: SliceEvent[]) {
  if (state.phase !== "playing") return;
  state.lives -= 1;
  if (state.lives <= 0) {
    state.lives = 0;
    state.phase = "over";
    finishCombo(state, events);
    events.push({ type: "over" });
  }
}

// 続けて切った数を締めて、ボーナスを入れる
function finishCombo(state: SliceState, events: SliceEvent[]) {
  const { count, x, y } = state.combo;
  if (count >= COMBO_MIN) {
    const bonus = count * COMBO_BONUS;
    state.score += bonus;
    events.push({ type: "combo", x, y, count, bonus });
  }
  state.combo = { count: 0, last: 0, x: 0, y: 0 };
}

// 時間を dt 秒進める
export function step(state: SliceState, dt: number): SliceEvent[] {
  const events: SliceEvent[] = [];
  if (state.phase === "ready") return events;
  if (state.phase === "playing") {
    state.time += dt;
    if (state.time >= state.nextWave) queueWave(state);
    const due = state.queue.filter((entry) => entry.at <= state.time);
    if (due.length > 0) {
      state.queue = state.queue.filter((entry) => entry.at > state.time);
      state.items.push(...due.map((entry) => entry.item));
    }
    if (state.combo.count > 0 && state.time - state.combo.last > COMBO_WINDOW) finishCombo(state, events);
  }
  const t = dt * speedAt(state.time);
  for (const body of [...state.items, ...state.halves]) {
    body.vy += GRAVITY * t;
    body.x += body.vx * t;
    body.y += body.vy * t;
    body.angle += body.spin * t;
  }
  const fallen = state.items.filter((item) => item.vy > 0 && item.y - item.r > FIELD_HEIGHT);
  if (fallen.length > 0) {
    state.items = state.items.filter((item) => !fallen.includes(item));
    for (const item of fallen) {
      if (item.kind === "bomb" || state.phase !== "playing") continue;
      events.push({ type: "drop", x: Math.min(FIELD_WIDTH - 16, Math.max(16, item.x)) });
      loseLife(state, events);
    }
  }
  state.halves = state.halves.filter((half) => half.y - half.r < FIELD_HEIGHT + 20);
  return events;
}

// 点 (px, py) と線分 a-b の距離
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// 指が a から b へ、速さ speed（単位 / 秒）でなぞった。当たった物を切る
export function slice(state: SliceState, ax: number, ay: number, bx: number, by: number, speed: number): SliceEvent[] {
  const events: SliceEvent[] = [];
  if (state.phase !== "playing" || speed < MIN_SLICE_SPEED) return events;
  const hit = state.items.filter((item) => distanceToSegment(item.x, item.y, ax, ay, bx, by) <= item.r);
  if (hit.length === 0) return events;
  state.items = state.items.filter((item) => !hit.includes(item));
  const cut = Math.atan2(by - ay, bx - ax);
  // 切り口に垂直な向き（半分どうしが離れていく向き）
  const nx = -Math.sin(cut);
  const ny = Math.cos(cut);
  for (const item of hit) {
    if (item.kind === "bomb") {
      events.push({ type: "bomb", x: item.x, y: item.y });
      finishCombo(state, events);
      loseLife(state, events);
      if (state.phase !== "playing") break;
      continue;
    }
    state.score += POINTS_PER_CUT;
    state.cuts += 1;
    if (state.combo.count > 0 && state.time - state.combo.last > COMBO_WINDOW) finishCombo(state, events);
    state.combo = { count: state.combo.count + 1, last: state.time, x: item.x, y: item.y };
    events.push({ type: "cut", x: item.x, y: item.y, kind: item.kind, angle: cut });
    for (const side of [1, -1] as const) {
      state.halves.push({
        kind: item.kind,
        x: item.x + nx * side * 3,
        y: item.y + ny * side * 3,
        vx: item.vx * 0.6 + nx * side * 70,
        vy: Math.min(item.vy, 0) * 0.4 + ny * side * 70 - 40,
        r: item.r,
        angle: 0,
        spin: side * between(state, 2, 5),
        cut,
        side,
      });
    }
  }
  return events;
}
