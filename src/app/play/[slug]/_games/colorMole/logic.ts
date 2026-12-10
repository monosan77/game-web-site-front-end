// 色ハンマーもぐらたたきのルール（React 非依存）。step で時間を進め、hit で穴を叩く。どちらも起きたことを返す
import {
  ANGRY_SHOW_TIME,
  BOMB_FROM,
  BOMB_RATE_MAX,
  BOMB_RATE_START,
  CHAMELEON_CYCLE,
  CHAMELEON_FROM,
  CHAMELEON_RATE_MAX,
  CHAMELEON_RATE_START,
  COMBO_RATE_STEP,
  COMBO_STEP,
  HIT_POINTS,
  HIT_SHOW_TIME,
  HOLES,
  LEAVE_TIME,
  LIFE_MIN,
  LIFE_SHRINK_PER_SEC,
  LIFE_START,
  MAX_COMBO_RATE,
  MAX_UP,
  MISS_LIMIT,
  MORE_UP_EVERY,
  RAINBOW_FROM,
  RAINBOW_POINTS,
  RAINBOW_RATE,
  SAME_COLOR_BONUS,
  SPAWN_MIN,
  SPAWN_SHRINK_PER_SEC,
  SPAWN_START,
  SPECIAL_RATE_GROWTH,
  TWO_COLORS_UNTIL,
} from "@/app/play/[slug]/_games/colorMole/constants";

// ハンマーともぐらの色（0: 赤 / 1: 青 / 2: 黄）
export type HammerColor = 0 | 1 | 2;
export const HAMMER_COLORS: HammerColor[] = [0, 1, 2];

// normal: ふつう / rainbow: 虹（どの色でも叩ける） / chameleon: 色が変わる / bomb: 爆弾（叩いてはいけない）
export type MoleKind = "normal" | "rainbow" | "chameleon" | "bomb";
// up: 出ている（叩ける） / leaving: 引っこんでいる / hit: 叩かれた / angry: 違う色で叩かれて怒った / boom: 爆発した
export type MoleState = "up" | "leaving" | "hit" | "angry" | "boom";

export type Mole = {
  id: number;
  hole: number;
  kind: MoleKind;
  // ふつう・カメレオン（出たときの色）の色
  color: HammerColor;
  // カメレオンの色の数（出たときに2色か3色か）
  colorCount: number;
  state: MoleState;
  // 出てからの時間
  age: number;
  // 出ている時間
  life: number;
  // 今の state になってからの時間
  stateAge: number;
};

export type MolePhase = "ready" | "playing" | "over";

export type MoleGameState = {
  phase: MolePhase;
  elapsed: number;
  // 次のもぐらが出るまでの時間
  untilSpawn: number;
  moles: Mole[];
  hammer: HammerColor;
  score: number;
  combo: number;
  misses: number;
  // 前に叩いたもぐらの色（同じ色を続けたボーナス用）
  lastHitColor: HammerColor | null;
  nextId: number;
};

export type MoleEvent =
  | { type: "hit"; hole: number; points: number; rate: number; sameColor: boolean }
  | { type: "rainbow"; hole: number; points: number; recovered: boolean }
  | { type: "wrong"; hole: number }
  | { type: "boom"; hole: number }
  | { type: "escape"; hole: number }
  | { type: "spawn"; hole: number; kind: MoleKind }
  | { type: "over" };

export function createInitialState(): MoleGameState {
  return {
    phase: "ready",
    elapsed: 0,
    untilSpawn: 0.4,
    moles: [],
    hammer: 0,
    score: 0,
    combo: 0,
    misses: 0,
    lastHitColor: null,
    nextId: 1,
  };
}

export function start(state: MoleGameState) {
  if (state.phase === "ready") state.phase = "playing";
}

// 今の難しさ
export function difficulty(elapsed: number) {
  return {
    life: Math.max(LIFE_MIN, LIFE_START - elapsed * LIFE_SHRINK_PER_SEC),
    spawnInterval: Math.max(SPAWN_MIN, SPAWN_START - elapsed * SPAWN_SHRINK_PER_SEC),
    maxUp: Math.min(MAX_UP, 1 + Math.floor(elapsed / MORE_UP_EVERY)),
    colorCount: elapsed < TWO_COLORS_UNTIL ? 2 : 3,
    rainbowRate: elapsed >= RAINBOW_FROM ? RAINBOW_RATE : 0,
    bombRate:
      elapsed >= BOMB_FROM ? Math.min(BOMB_RATE_MAX, BOMB_RATE_START + (elapsed - BOMB_FROM) * SPECIAL_RATE_GROWTH) : 0,
    chameleonRate:
      elapsed >= CHAMELEON_FROM
        ? Math.min(CHAMELEON_RATE_MAX, CHAMELEON_RATE_START + (elapsed - CHAMELEON_FROM) * SPECIAL_RATE_GROWTH)
        : 0,
  };
}

// もぐらの今の色（カメレオンは時間で変わる。虹・爆弾は null）
export function moleColor(mole: Mole): HammerColor | null {
  if (mole.kind === "rainbow" || mole.kind === "bomb") return null;
  if (mole.kind === "normal") return mole.color;
  return ((mole.color + Math.floor(mole.age / CHAMELEON_CYCLE)) % mole.colorCount) as HammerColor;
}

// コンボの倍率（コンボ5ごとに +0.5、最大 ×3）
export function comboRate(combo: number): number {
  return Math.min(MAX_COMBO_RATE, 1 + Math.floor(combo / COMBO_STEP) * COMBO_RATE_STEP);
}

function setState(mole: Mole, next: MoleState) {
  mole.state = next;
  mole.stateAge = 0;
}

function miss(state: MoleGameState, events: MoleEvent[]) {
  state.combo = 0;
  state.misses += 1;
  if (state.misses >= MISS_LIMIT && state.phase === "playing") {
    state.phase = "over";
    events.push({ type: "over" });
  }
}

function spawn(state: MoleGameState, random: () => number, events: MoleEvent[]) {
  const level = difficulty(state.elapsed);
  const active = state.moles.filter((mole) => mole.state === "up").length;
  if (active >= level.maxUp) return;
  const used = new Set(state.moles.map((mole) => mole.hole));
  const free = Array.from({ length: HOLES }, (_, i) => i).filter((hole) => !used.has(hole));
  if (free.length === 0) return;
  const hole = free[Math.floor(random() * free.length)];
  const roll = random();
  let kind: MoleKind = "normal";
  if (roll < level.rainbowRate) kind = "rainbow";
  else if (roll < level.rainbowRate + level.bombRate) kind = "bomb";
  else if (roll < level.rainbowRate + level.bombRate + level.chameleonRate) kind = "chameleon";
  state.moles.push({
    id: state.nextId++,
    hole,
    kind,
    color: Math.floor(random() * level.colorCount) as HammerColor,
    colorCount: level.colorCount,
    state: "up",
    age: 0,
    // カメレオンは色が変わるのを待つ時間が要るので、少し長く出ている
    life: kind === "chameleon" ? level.life * 1.6 : level.life,
    stateAge: 0,
  });
  events.push({ type: "spawn", hole, kind });
}

// 時間を dt 秒進める
export function step(state: MoleGameState, dt: number, random: () => number = Math.random): MoleEvent[] {
  const events: MoleEvent[] = [];
  if (state.phase === "ready") return events;
  if (state.phase === "playing") state.elapsed += dt;

  for (const mole of state.moles) {
    mole.age += dt;
    mole.stateAge += dt;
    if (mole.state === "up" && mole.age >= mole.life && state.phase === "playing") {
      setState(mole, "leaving");
      // ふつう・カメレオンを逃がしたらミス（虹・爆弾は逃げてもよい）
      if (mole.kind === "normal" || mole.kind === "chameleon") {
        events.push({ type: "escape", hole: mole.hole });
        miss(state, events);
      }
    }
  }
  state.moles = state.moles.filter((mole) => {
    if (mole.state === "leaving") return mole.stateAge < LEAVE_TIME;
    if (mole.state === "hit") return mole.stateAge < HIT_SHOW_TIME;
    if (mole.state === "angry" || mole.state === "boom") return mole.stateAge < ANGRY_SHOW_TIME;
    return true;
  });

  if (state.phase !== "playing") return events;
  state.untilSpawn -= dt;
  if (state.untilSpawn <= 0) {
    spawn(state, random, events);
    state.untilSpawn += difficulty(state.elapsed).spawnInterval;
  }
  return events;
}

export function setHammer(state: MoleGameState, color: HammerColor) {
  state.hammer = color;
}

// 穴を叩く
export function hit(state: MoleGameState, hole: number): MoleEvent[] {
  const events: MoleEvent[] = [];
  if (state.phase !== "playing") return events;
  const mole = state.moles.find((m) => m.hole === hole && m.state === "up");
  if (!mole) return events;

  if (mole.kind === "bomb") {
    setState(mole, "boom");
    events.push({ type: "boom", hole });
    miss(state, events);
    return events;
  }
  if (mole.kind === "rainbow") {
    setState(mole, "hit");
    state.combo += 1;
    const points = Math.round(RAINBOW_POINTS * comboRate(state.combo));
    state.score += points;
    const recovered = state.misses > 0;
    if (recovered) state.misses -= 1;
    events.push({ type: "rainbow", hole, points, recovered });
    return events;
  }
  const color = moleColor(mole);
  if (color !== state.hammer) {
    setState(mole, "angry");
    events.push({ type: "wrong", hole });
    miss(state, events);
    return events;
  }
  setState(mole, "hit");
  state.combo += 1;
  const sameColor = state.lastHitColor === color;
  state.lastHitColor = color;
  const rate = comboRate(state.combo);
  const points = Math.round((HIT_POINTS + (sameColor ? SAME_COLOR_BONUS : 0)) * rate);
  state.score += points;
  events.push({ type: "hit", hole, points, rate, sameColor });
  return events;
}
