// まるっとマージのルール（React 非依存）。玉を落とし、同じ段階どうしがふれたら合体させる
import { CIRCLE_STEP, stepCircles, type Circle, type CircleWorld } from "@/app/play/[slug]/_games/circlePhysics";
import {
  DROP_COOLDOWN,
  DROP_LEVELS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FRICTION,
  GRAVITY,
  HOLD_Y,
  ITERATIONS,
  LINE_Y,
  MAX_LEVEL,
  MERGE_POP,
  OVER_GRACE,
  OVER_LIMIT,
  RADII,
  RESTITUTION,
  VANISH_BONUS,
} from "@/app/play/[slug]/_games/maruttoMerge/constants";

export type Random = () => number;

export type Ball = Circle & {
  id: number;
  // 段階（1〜MAX_LEVEL）
  level: number;
  // 生まれてからの時間（秒）
  age: number;
};

export type MergePhase = "playing" | "over";

export type MergeState = {
  phase: MergePhase;
  balls: Ball[];
  // 持っている玉と次の玉の段階
  held: number;
  next: number;
  // 落とす位置（玉の中心の x）
  dropX: number;
  // 次を落とせるまでの残り（秒）
  cooldown: number;
  // 線より上に続けてはみ出している時間（秒）。いちばん長い玉のもの
  overTime: number;
  score: number;
  // 作った中でいちばん大きい段階
  bestLevel: number;
  nextId: number;
};

export type MergeEvent =
  | { type: "drop"; level: number }
  | { type: "merge"; level: number; x: number; y: number; points: number }
  | { type: "vanish"; x: number; y: number; points: number }
  | { type: "over" };

export const WORLD: CircleWorld = {
  width: FIELD_WIDTH,
  height: FIELD_HEIGHT,
  gravity: GRAVITY,
  restitution: RESTITUTION,
  friction: FRICTION,
  iterations: ITERATIONS,
};

export const radiusOf = (level: number) => RADII[level - 1];

// n 段階目ができたときの点（1＋2＋…＋n）
export const mergePoints = (level: number) => (level * (level + 1)) / 2;

export const randomDropLevel = (random: Random) => 1 + Math.floor(random() * DROP_LEVELS);

export function clampDropX(x: number, level: number): number {
  const r = radiusOf(level);
  return Math.max(r, Math.min(FIELD_WIDTH - r, x));
}

export function createInitialState(random: Random = Math.random): MergeState {
  return {
    phase: "playing",
    balls: [],
    held: randomDropLevel(random),
    next: randomDropLevel(random),
    dropX: FIELD_WIDTH / 2,
    cooldown: 0,
    overTime: 0,
    score: 0,
    bestLevel: 0,
    nextId: 1,
  };
}

function createBall(state: MergeState, level: number, x: number, y: number): Ball {
  return { id: state.nextId++, level, x, y, vx: 0, vy: 0, r: radiusOf(level), angle: 0, spin: 0, age: 0 };
}

export const canDrop = (state: MergeState) => state.phase === "playing" && state.cooldown <= 0;

// 持っている玉を落とす。落とせないときは何もしない（state をそのまま返す）
export function drop(state: MergeState, random: Random = Math.random): { state: MergeState; events: MergeEvent[] } {
  if (!canDrop(state)) return { state, events: [] };
  const x = clampDropX(state.dropX, state.held);
  const ball = createBall(state, state.held, x, HOLD_Y);
  // 横の位置がちょうど同じ玉が積み重なって止まらないよう、ごくわずかにずらす
  ball.x += (random() - 0.5) * 0.02;
  state.balls.push(ball);
  const events: MergeEvent[] = [{ type: "drop", level: state.held }];
  state.held = state.next;
  state.next = randomDropLevel(random);
  state.cooldown = DROP_COOLDOWN;
  return { state, events };
}

// 1回分（CIRCLE_STEP）進める。玉の状態は、そのまま書き換える
export function step(state: MergeState): MergeEvent[] {
  if (state.phase !== "playing") return [];
  const events: MergeEvent[] = [];
  state.cooldown = Math.max(0, state.cooldown - CIRCLE_STEP);
  const contacts = stepCircles(state.balls, WORLD, CIRCLE_STEP);

  // 同じ段階どうしがふれていたら合体させる（1回に1つの玉は1回だけ）
  const removed = new Set<number>();
  const born: Ball[] = [];
  for (const { a, b } of contacts) {
    const first = state.balls[a];
    const second = state.balls[b];
    if (first.level !== second.level || removed.has(a) || removed.has(b)) continue;
    removed.add(a);
    removed.add(b);
    const x = (first.x + second.x) / 2;
    const y = (first.y + second.y) / 2;
    if (first.level === MAX_LEVEL) {
      state.score += VANISH_BONUS;
      events.push({ type: "vanish", x, y, points: VANISH_BONUS });
      continue;
    }
    const level = first.level + 1;
    const ball = createBall(state, level, x, y);
    ball.vx = (first.vx + second.vx) / 2;
    ball.vy = Math.min((first.vy + second.vy) / 2, 0) - MERGE_POP;
    ball.angle = (first.angle + second.angle) / 2;
    born.push(ball);
    const points = mergePoints(level);
    state.score += points;
    state.bestLevel = Math.max(state.bestLevel, level);
    events.push({ type: "merge", level, x, y, points });
  }
  if (removed.size > 0 || born.length > 0) {
    state.balls = state.balls.filter((_, index) => !removed.has(index)).concat(born);
  }

  // 線より上にはみ出している玉（生まれたばかりの玉は数えない）
  let over = false;
  for (const ball of state.balls) {
    ball.age += CIRCLE_STEP;
    if (ball.age > OVER_GRACE && ball.y - ball.r < LINE_Y) over = true;
  }
  state.overTime = over ? state.overTime + CIRCLE_STEP : 0;
  if (state.overTime >= OVER_LIMIT) {
    state.phase = "over";
    events.push({ type: "over" });
  }
  return events;
}
