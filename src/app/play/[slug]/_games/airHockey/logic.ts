// エアホッケーのルールと動き（React 非依存）。update は渡された状態を変えず、新しい状態を返す
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GOAL_PAUSE,
  GOAL_POINTS_PER_MATCH,
  GOAL_WIDTH,
  GOALS_TO_WIN,
  MALLET_BOUNCE,
  MALLET_RADIUS,
  MAX_STEP_DISTANCE,
  PLAYER_MALLET_SPEED,
  PUCK_FRICTION,
  PUCK_MAX_SPEED,
  PUCK_RADIUS,
  WALL_BOUNCE,
  WIN_POINTS_PER_MATCH,
} from "@/app/play/[slug]/_games/airHockey/constants";
import { createAiMemory, cpuTarget, type AiMemory } from "@/app/play/[slug]/_games/airHockey/ai";
import { START_MATCH, opponentAt } from "@/app/play/[slug]/_games/airHockey/opponents";

export type Vec = { x: number; y: number };
export type Body = { x: number; y: number; vx: number; vy: number };
export type Side = "player" | "cpu";

// ready: 最初の操作待ち / playing: プレイ中 / goal: ゴールが決まって再開待ち /
// matchEnd: 勝った（次の対戦へ進める） / over: 負けてゲーム終了
export type Phase = "ready" | "playing" | "goal" | "matchEnd" | "over";

export type HockeyState = {
  match: number;
  phase: Phase;
  puck: Body;
  player: Body;
  cpu: Body;
  playerGoals: number;
  cpuGoals: number;
  score: number;
  // goal の経過時間（秒）
  phaseTime: number;
  // 直前に点を取られた側（そちらの陣地にパックを置いて再開する）
  conceded: Side;
  ai: AiMemory;
};

export type HockeyEvent =
  | { type: "hit"; by: Side; x: number; y: number; speed: number }
  | { type: "wall"; x: number; y: number; speed: number }
  | { type: "goal"; by: Side; x: number; points: number }
  | { type: "matchEnd"; outcome: "win" | "lose"; points: number };

const HALF = FIELD_HEIGHT / 2;
const GOAL_LEFT = (FIELD_WIDTH - GOAL_WIDTH) / 2;
const GOAL_RIGHT = (FIELD_WIDTH + GOAL_WIDTH) / 2;
// ゴールの両端の柱（パックはここで跳ね返る）
const POSTS: Vec[] = [
  { x: GOAL_LEFT, y: 0 },
  { x: GOAL_RIGHT, y: 0 },
  { x: GOAL_LEFT, y: FIELD_HEIGHT },
  { x: GOAL_RIGHT, y: FIELD_HEIGHT },
];

// マレットが動ける範囲
export const PLAYER_AREA = {
  minX: MALLET_RADIUS,
  maxX: FIELD_WIDTH - MALLET_RADIUS,
  minY: HALF + MALLET_RADIUS,
  maxY: FIELD_HEIGHT - MALLET_RADIUS,
};
export const CPU_AREA = {
  minX: MALLET_RADIUS,
  maxX: FIELD_WIDTH - MALLET_RADIUS,
  minY: MALLET_RADIUS,
  maxY: HALF - MALLET_RADIUS,
};
type Area = typeof PLAYER_AREA;

export const PLAYER_HOME: Vec = { x: FIELD_WIDTH / 2, y: FIELD_HEIGHT - 60 };
export const CPU_HOME: Vec = { x: FIELD_WIDTH / 2, y: 60 };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function speedOf(body: { vx: number; vy: number }) {
  return Math.hypot(body.vx, body.vy);
}

// 点を取られた側の陣地の真ん中に、止まったパックを置く
function servePuck(conceded: Side): Body {
  return { x: FIELD_WIDTH / 2, y: conceded === "player" ? FIELD_HEIGHT * 0.68 : FIELD_HEIGHT * 0.32, vx: 0, vy: 0 };
}

export function createInitialState(match = START_MATCH, score = 0): HockeyState {
  return {
    match,
    phase: "ready",
    puck: servePuck("player"),
    player: { ...PLAYER_HOME, vx: 0, vy: 0 },
    cpu: { ...CPU_HOME, vx: 0, vy: 0 },
    playerGoals: 0,
    cpuGoals: 0,
    score,
    phaseTime: 0,
    conceded: "player",
    ai: createAiMemory(),
  };
}

export function start(state: HockeyState): HockeyState {
  return state.phase === "ready" ? { ...state, phase: "playing" } : state;
}

// 勝ったあと、次の対戦を始める（最初の操作を待たずにすぐ始まる）
export function nextMatch(state: HockeyState): HockeyState {
  return { ...createInitialState(state.match + 1, state.score), phase: "playing" };
}

export function clampToArea(point: Vec, area: Area): Vec {
  return { x: clamp(point.x, area.minX, area.maxX), y: clamp(point.y, area.minY, area.maxY) };
}

// マレットを目標へ、速さの上限まで動かす（速さは打つ強さに使う）
function moveMallet(mallet: Body, target: Vec, maxSpeed: number, dt: number, area: Area) {
  const goal = clampToArea(target, area);
  let dx = goal.x - mallet.x;
  let dy = goal.y - mallet.y;
  const distance = Math.hypot(dx, dy);
  const limit = maxSpeed * dt;
  if (distance > limit) {
    dx *= limit / distance;
    dy *= limit / distance;
  }
  mallet.x += dx;
  mallet.y += dy;
  mallet.vx = dt > 0 ? dx / dt : 0;
  mallet.vy = dt > 0 ? dy / dt : 0;
}

function limitPuckSpeed(puck: Body) {
  const speed = speedOf(puck);
  if (speed > PUCK_MAX_SPEED) {
    puck.vx *= PUCK_MAX_SPEED / speed;
    puck.vy *= PUCK_MAX_SPEED / speed;
  }
}

// パックとマレット（重さは無限大とみなす）の当たり。当たったら、ぶつかった速さを返す
function collideMallet(puck: Body, mallet: Body): number {
  const dx = puck.x - mallet.x;
  const dy = puck.y - mallet.y;
  const distance = Math.hypot(dx, dy);
  const reach = PUCK_RADIUS + MALLET_RADIUS;
  if (distance >= reach) return 0;
  // ちょうど重なったときは、マレットから見て相手の陣地の向きへ押し出す
  const nx = distance > 0 ? dx / distance : 0;
  const ny = distance > 0 ? dy / distance : mallet.y > HALF ? -1 : 1;
  puck.x = mallet.x + nx * reach;
  puck.y = mallet.y + ny * reach;
  const relative = (puck.vx - mallet.vx) * nx + (puck.vy - mallet.vy) * ny;
  if (relative >= 0) return 0;
  puck.vx -= (1 + MALLET_BOUNCE) * relative * nx;
  puck.vy -= (1 + MALLET_BOUNCE) * relative * ny;
  limitPuckSpeed(puck);
  return -relative;
}

// 壁・ゴールの柱との当たり。跳ね返ったら、その速さを返す
function collideWalls(puck: Body): number {
  let hit = 0;
  if (puck.x < PUCK_RADIUS) {
    puck.x = PUCK_RADIUS;
    if (puck.vx < 0) {
      hit = Math.max(hit, -puck.vx);
      puck.vx = -puck.vx * WALL_BOUNCE;
    }
  } else if (puck.x > FIELD_WIDTH - PUCK_RADIUS) {
    puck.x = FIELD_WIDTH - PUCK_RADIUS;
    if (puck.vx > 0) {
      hit = Math.max(hit, puck.vx);
      puck.vx = -puck.vx * WALL_BOUNCE;
    }
  }
  const inMouth = puck.x > GOAL_LEFT && puck.x < GOAL_RIGHT;
  if (!inMouth) {
    if (puck.y < PUCK_RADIUS) {
      puck.y = PUCK_RADIUS;
      if (puck.vy < 0) {
        hit = Math.max(hit, -puck.vy);
        puck.vy = -puck.vy * WALL_BOUNCE;
      }
    } else if (puck.y > FIELD_HEIGHT - PUCK_RADIUS) {
      puck.y = FIELD_HEIGHT - PUCK_RADIUS;
      if (puck.vy > 0) {
        hit = Math.max(hit, puck.vy);
        puck.vy = -puck.vy * WALL_BOUNCE;
      }
    }
  }
  for (const post of POSTS) {
    const dx = puck.x - post.x;
    const dy = puck.y - post.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= PUCK_RADIUS || distance === 0) continue;
    const nx = dx / distance;
    const ny = dy / distance;
    puck.x = post.x + nx * PUCK_RADIUS;
    puck.y = post.y + ny * PUCK_RADIUS;
    const normal = puck.vx * nx + puck.vy * ny;
    if (normal < 0) {
      hit = Math.max(hit, -normal);
      puck.vx -= (1 + WALL_BOUNCE) * normal * nx;
      puck.vy -= (1 + WALL_BOUNCE) * normal * ny;
    }
  }
  return hit;
}

// 壁に押しつけられたパックがマレットにめり込んだままにならないよう、マレットのほうを押し戻す
function separate(puck: Body, mallet: Body, area: Area) {
  const dx = mallet.x - puck.x;
  const dy = mallet.y - puck.y;
  const distance = Math.hypot(dx, dy);
  const reach = PUCK_RADIUS + MALLET_RADIUS;
  if (distance >= reach || distance === 0) return;
  const pushed = clampToArea({ x: puck.x + (dx / distance) * reach, y: puck.y + (dy / distance) * reach }, area);
  mallet.x = pushed.x;
  mallet.y = pushed.y;
}

export type Input = {
  // あなたのマレットの目標（論理座標）。null なら今の位置のまま
  target: Vec | null;
};

// 時間 dt（秒）だけ進める
export function update(
  state: HockeyState,
  dt: number,
  input: Input,
  random: () => number = Math.random,
): { state: HockeyState; events: HockeyEvent[] } {
  const events: HockeyEvent[] = [];
  if (state.phase === "ready" || state.phase === "matchEnd" || state.phase === "over") {
    return { state, events };
  }
  const s: HockeyState = {
    ...state,
    puck: { ...state.puck },
    player: { ...state.player },
    cpu: { ...state.cpu },
    ai: { ...state.ai, target: { ...state.ai.target } },
  };
  const opponent = opponentAt(s.match);
  const playerTarget = input.target ?? { x: s.player.x, y: s.player.y };

  if (s.phase === "goal") {
    s.phaseTime += dt;
    moveMallet(s.player, playerTarget, PLAYER_MALLET_SPEED, dt, PLAYER_AREA);
    moveMallet(s.cpu, CPU_HOME, opponent.speed, dt, CPU_AREA);
    if (s.phaseTime >= GOAL_PAUSE) {
      s.phase = "playing";
      s.phaseTime = 0;
      s.puck = servePuck(s.conceded);
      separate(s.puck, s.player, PLAYER_AREA);
      separate(s.puck, s.cpu, CPU_AREA);
    }
    return { state: s, events };
  }

  const cpuGoal = cpuTarget(s, opponent, dt, random);
  // 速いものほど細かく分けて当たりを調べる（すり抜けを防ぐ）
  const fastest = Math.max(speedOf(s.puck), PLAYER_MALLET_SPEED, opponent.speed);
  const steps = Math.min(60, Math.max(1, Math.ceil((fastest * dt) / MAX_STEP_DISTANCE)));
  const h = dt / steps;
  const friction = Math.exp(-PUCK_FRICTION * h);
  let wallHit = 0;
  for (let i = 0; i < steps; i++) {
    moveMallet(s.player, playerTarget, PLAYER_MALLET_SPEED, h, PLAYER_AREA);
    moveMallet(s.cpu, cpuGoal, opponent.speed, h, CPU_AREA);
    s.puck.x += s.puck.vx * h;
    s.puck.y += s.puck.vy * h;
    s.puck.vx *= friction;
    s.puck.vy *= friction;

    for (const [side, mallet] of [
      ["player", s.player],
      ["cpu", s.cpu],
    ] as const) {
      const speed = collideMallet(s.puck, mallet);
      if (speed > 0) events.push({ type: "hit", by: side, x: s.puck.x, y: s.puck.y, speed });
    }
    wallHit = Math.max(wallHit, collideWalls(s.puck));
    separate(s.puck, s.player, PLAYER_AREA);
    separate(s.puck, s.cpu, CPU_AREA);

    // パックの中心がゴールの線を越えたら点
    const scorer: Side | null = s.puck.y < 0 ? "player" : s.puck.y > FIELD_HEIGHT ? "cpu" : null;
    if (scorer) {
      scoreGoal(s, scorer, events);
      break;
    }
  }
  if (wallHit > 0) events.push({ type: "wall", x: s.puck.x, y: s.puck.y, speed: wallHit });
  return { state: s, events };
}

function scoreGoal(s: HockeyState, scorer: Side, events: HockeyEvent[]) {
  const x = s.puck.x;
  let points = 0;
  if (scorer === "player") {
    s.playerGoals += 1;
    points = GOAL_POINTS_PER_MATCH * s.match;
    s.score += points;
  } else {
    s.cpuGoals += 1;
  }
  s.conceded = scorer === "player" ? "cpu" : "player";
  s.puck = { ...s.puck, vx: 0, vy: 0 };
  events.push({ type: "goal", by: scorer, x, points });

  if (s.playerGoals >= GOALS_TO_WIN) {
    const winPoints = WIN_POINTS_PER_MATCH * s.match;
    s.score += winPoints;
    s.phase = "matchEnd";
    events.push({ type: "matchEnd", outcome: "win", points: winPoints });
  } else if (s.cpuGoals >= GOALS_TO_WIN) {
    s.phase = "over";
    events.push({ type: "matchEnd", outcome: "lose", points: 0 });
  } else {
    s.phase = "goal";
    s.phaseTime = 0;
  }
}

// 鏡に映した状態（上下を入れ替え、あなたと CPU を入れ替える）。CPU の考え方を下側にも使うため（テスト用）
export function mirror(state: HockeyState): HockeyState {
  const flip = (body: Body): Body => ({ x: body.x, y: FIELD_HEIGHT - body.y, vx: body.vx, vy: -body.vy });
  return { ...state, puck: flip(state.puck), player: flip(state.cpu), cpu: flip(state.player) };
}
