// ピンボールのルール（React 非依存）。状態はそのまま書き換えて進める
import {
  collideCircleCircle,
  collideCircleSegment,
  type Circle,
  type Segment,
} from "@/app/play/[slug]/_games/circlePhysics";
import {
  ALL_TARGETS_POINTS,
  BALL_RADIUS,
  BALL_SAVE_SECONDS,
  BALLS,
  BUMPER_KICK,
  BUMPER_POINTS,
  FIELD_HEIGHT,
  FLIPPER_DOWN_SPEED,
  FLIPPER_LENGTH,
  FLIPPER_RESTITUTION,
  FLIPPER_REST_ANGLE,
  FLIPPER_THICKNESS,
  FLIPPER_UP_ANGLE,
  FLIPPER_UP_SPEED,
  GRAVITY,
  HIT_COOLDOWN,
  MAX_MULTIPLIER,
  MAX_SPEED,
  NEXT_BALL_DELAY,
  PLUNGER_CHARGE_TIME,
  PLUNGER_MAX_SPEED,
  PLUNGER_MIN_SPEED,
  SLING_KICK,
  SLING_POINTS,
  STEP,
  TARGET_POINTS,
  WALL_RESTITUTION,
} from "@/app/play/[slug]/_games/pinball/constants";
import {
  BUMPERS,
  LANE_LEFT,
  LANE_RADIUS,
  LANES,
  LEFT_PIVOT,
  PLUNGER_X,
  PLUNGER_Y,
  RIGHT_PIVOT,
  SLINGS,
  TARGETS,
  WALLS,
} from "@/app/play/[slug]/_games/pinball/table";

export type Side = "left" | "right";

export type Flipper = {
  side: Side;
  // 角度（左のフリッパーの向き。右は左右反転して使う）と、その速さ
  angle: number;
  speed: number;
  pressed: boolean;
};

// ready: 打ち出しレーンで止まっている / rolling: 台の上 / drained: 落ちて次の玉を待っている / over: 終わり
export type BallPhase = "ready" | "rolling" | "drained" | "over";

export type PinballState = {
  phase: BallPhase;
  ball: Circle;
  flippers: [Flipper, Flipper];
  // 残りの玉（今の玉を含む）
  balls: number;
  // 打ち出しを押している時間（秒）。押していなければ null
  charge: number | null;
  // 打ち出してからの時間（秒）と、ボールセーブを使ったか
  sinceLaunch: number;
  saveUsed: boolean;
  multiplier: number;
  lanes: boolean[];
  targets: boolean[];
  score: number;
  // 次の玉を出すまでの残り（秒）
  drainTimer: number;
  // 当たったものごとの、続けて点が入らない残り時間と、光らせる残り時間
  cooldowns: Record<string, number>;
  flashes: Record<string, number>;
  // 玉がレーンの上にいたか（通り抜けた瞬間だけ点灯させる）
  insideLane: boolean[];
};

export type PinballEvent =
  | { type: "bumper"; index: number; x: number; y: number; points: number }
  | { type: "sling"; index: number; x: number; y: number; points: number }
  | { type: "target"; index: number; x: number; y: number; points: number }
  | { type: "allTargets"; points: number }
  | { type: "lane"; index: number }
  | { type: "multiplier"; multiplier: number }
  | { type: "flip"; side: Side }
  | { type: "launch"; power: number }
  | { type: "wall"; impact: number }
  | { type: "save" }
  | { type: "drain"; ballsLeft: number }
  | { type: "over" };

function placeBall(state: PinballState) {
  state.ball = { x: PLUNGER_X, y: PLUNGER_Y, vx: 0, vy: 0, r: BALL_RADIUS, angle: 0, spin: 0 };
  state.phase = "ready";
  state.charge = null;
  state.insideLane = LANES.map(() => false);
}

export function createInitialState(): PinballState {
  const state: PinballState = {
    phase: "ready",
    ball: { x: PLUNGER_X, y: PLUNGER_Y, vx: 0, vy: 0, r: BALL_RADIUS, angle: 0, spin: 0 },
    flippers: [
      { side: "left", angle: FLIPPER_REST_ANGLE, speed: 0, pressed: false },
      { side: "right", angle: FLIPPER_REST_ANGLE, speed: 0, pressed: false },
    ],
    balls: BALLS,
    charge: null,
    sinceLaunch: 0,
    saveUsed: false,
    multiplier: 1,
    lanes: LANES.map(() => false),
    targets: TARGETS.map(() => true),
    score: 0,
    drainTimer: 0,
    cooldowns: {},
    flashes: {},
    insideLane: LANES.map(() => false),
  };
  placeBall(state);
  return state;
}

// フリッパーの根元と先（台の座標）
export function flipperSegment(flipper: Flipper): Segment {
  const pivot = flipper.side === "left" ? LEFT_PIVOT : RIGHT_PIVOT;
  const direction = flipper.side === "left" ? 1 : -1;
  return {
    x1: pivot.x,
    y1: pivot.y,
    x2: pivot.x + Math.cos(flipper.angle) * FLIPPER_LENGTH * direction,
    y2: pivot.y + Math.sin(flipper.angle) * FLIPPER_LENGTH,
  };
}

// フリッパーを押す・離す。押したときは、点灯しているレーンを押した向きにずらす（狙いやすくするため）
export function setFlipper(state: PinballState, side: Side, pressed: boolean): PinballEvent[] {
  const flipper = state.flippers[side === "left" ? 0 : 1];
  if (flipper.pressed === pressed || state.phase === "over") return [];
  flipper.pressed = pressed;
  if (!pressed) return [];
  const lanes = state.lanes;
  state.lanes = side === "left" ? [...lanes.slice(1), lanes[0]] : [lanes[lanes.length - 1], ...lanes.slice(0, -1)];
  return [{ type: "flip", side }];
}

// 打ち出しを押し始める・離す
export function startCharge(state: PinballState) {
  if (state.phase === "ready" && state.charge === null) state.charge = 0;
}

export function releaseCharge(state: PinballState): PinballEvent[] {
  if (state.phase !== "ready" || state.charge === null) return [];
  const power = Math.min(1, state.charge / PLUNGER_CHARGE_TIME);
  state.charge = null;
  state.ball.vy = -(PLUNGER_MIN_SPEED + (PLUNGER_MAX_SPEED - PLUNGER_MIN_SPEED) * power);
  state.phase = "rolling";
  state.sinceLaunch = 0;
  return [{ type: "launch", power }];
}

function addPoints(state: PinballState, base: number) {
  const points = base * state.multiplier;
  state.score += points;
  return points;
}

function ready(state: PinballState, key: string) {
  if ((state.cooldowns[key] ?? 0) > 0) return false;
  state.cooldowns[key] = HIT_COOLDOWN;
  state.flashes[key] = 0.2;
  return true;
}

function moveFlipper(flipper: Flipper, dt: number) {
  const target = flipper.pressed ? FLIPPER_UP_ANGLE : FLIPPER_REST_ANGLE;
  const speed = flipper.pressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED;
  const previous = flipper.angle;
  if (flipper.angle > target) flipper.angle = Math.max(target, flipper.angle - speed * dt);
  else flipper.angle = Math.min(target, flipper.angle + speed * dt);
  flipper.speed = (flipper.angle - previous) / dt;
}

function collideFlipper(state: PinballState, flipper: Flipper) {
  const segment = flipperSegment(flipper);
  const pivot = { x: segment.x1, y: segment.y1 };
  // 左右反転を戻した、台の上での回る速さ
  const omega = flipper.side === "left" ? flipper.speed : -flipper.speed;
  collideCircleSegment(state.ball, segment, {
    thickness: FLIPPER_THICKNESS,
    restitution: FLIPPER_RESTITUTION,
    friction: 0.05,
    surfaceVelocity: (x, y) => ({ vx: -omega * (y - pivot.y), vy: omega * (x - pivot.x) }),
  });
}

function limitSpeed(ball: Circle) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed;
    ball.vy *= MAX_SPEED / speed;
  }
}

// 1回分（STEP 秒）進める
export function step(state: PinballState): PinballEvent[] {
  const events: PinballEvent[] = [];
  const dt = STEP;
  for (const key of Object.keys(state.cooldowns)) state.cooldowns[key] = Math.max(0, state.cooldowns[key] - dt);
  for (const key of Object.keys(state.flashes)) state.flashes[key] = Math.max(0, state.flashes[key] - dt);
  for (const flipper of state.flippers) moveFlipper(flipper, dt);

  if (state.phase === "over") return events;
  if (state.phase === "drained") {
    state.drainTimer -= dt;
    if (state.drainTimer <= 0) placeBall(state);
    return events;
  }
  if (state.phase === "ready") {
    if (state.charge !== null) state.charge += dt;
    return events;
  }

  const ball = state.ball;
  state.sinceLaunch += dt;
  ball.vy += GRAVITY * dt;
  limitSpeed(ball);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.angle += (ball.vx / ball.r) * dt;

  for (const wall of WALLS) {
    const hit = collideCircleSegment(ball, wall, { restitution: WALL_RESTITUTION, friction: 0.02 });
    if (hit && hit.impact > 250) events.push({ type: "wall", impact: hit.impact });
  }

  BUMPERS.forEach((bumper, index) => {
    const hit = collideCircleCircle(ball, bumper.x, bumper.y, bumper.r, 0.6);
    if (!hit) return;
    // 当たったら外向きにはじく
    const outward = ball.vx * hit.nx + ball.vy * hit.ny;
    if (outward < BUMPER_KICK) {
      ball.vx += hit.nx * (BUMPER_KICK - outward);
      ball.vy += hit.ny * (BUMPER_KICK - outward);
    }
    if (ready(state, `bumper${index}`)) {
      events.push({ type: "bumper", index, x: bumper.x, y: bumper.y, points: addPoints(state, BUMPER_POINTS) });
    }
  });

  SLINGS.forEach((sling, index) => {
    for (const edge of sling.edges) collideCircleSegment(ball, edge, { restitution: WALL_RESTITUTION });
    const hit = collideCircleSegment(ball, sling.kick, { restitution: 0.5 });
    if (!hit) return;
    if (hit.impact > 60 && ready(state, `sling${index}`)) {
      ball.vx += hit.nx * SLING_KICK;
      ball.vy += hit.ny * SLING_KICK;
      events.push({ type: "sling", index, x: hit.x, y: hit.y, points: addPoints(state, SLING_POINTS) });
    }
  });

  TARGETS.forEach((target, index) => {
    if (!state.targets[index]) return;
    const hit = collideCircleSegment(ball, target, { thickness: 2, restitution: 0.4 });
    if (!hit) return;
    state.targets[index] = false;
    events.push({ type: "target", index, x: hit.x, y: hit.y, points: addPoints(state, TARGET_POINTS) });
    if (state.targets.every((up) => !up)) {
      events.push({ type: "allTargets", points: addPoints(state, ALL_TARGETS_POINTS) });
      state.targets = TARGETS.map(() => true);
    }
  });

  for (const flipper of state.flippers) collideFlipper(state, flipper);

  // 上のレーン: 通り抜けたら点灯。3つそろったら倍率を上げて消す
  LANES.forEach((lane, index) => {
    const inside = Math.hypot(ball.x - lane.x, ball.y - lane.y) < LANE_RADIUS;
    if (inside && !state.insideLane[index] && !state.lanes[index]) {
      state.lanes[index] = true;
      events.push({ type: "lane", index });
      if (state.lanes.every(Boolean)) {
        state.lanes = LANES.map(() => false);
        if (state.multiplier < MAX_MULTIPLIER) {
          state.multiplier += 1;
          events.push({ type: "multiplier", multiplier: state.multiplier });
        }
      }
    }
    state.insideLane[index] = inside;
  });

  // 打ち出しレーンに戻って止まったら、もう一度打ち出せる
  if (ball.x > LANE_LEFT && ball.y > PLUNGER_Y - 2 && Math.abs(ball.vy) < 30 && state.sinceLaunch > 0.3) {
    ball.x = PLUNGER_X;
    ball.y = PLUNGER_Y;
    ball.vx = 0;
    ball.vy = 0;
    state.phase = "ready";
    return events;
  }

  // 落ちた
  if (ball.y - ball.r > FIELD_HEIGHT) {
    if (!state.saveUsed && state.sinceLaunch < BALL_SAVE_SECONDS) {
      state.saveUsed = true;
      placeBall(state);
      events.push({ type: "save" });
      return events;
    }
    state.balls -= 1;
    state.multiplier = 1;
    state.saveUsed = false;
    if (state.balls <= 0) {
      state.phase = "over";
      events.push({ type: "drain", ballsLeft: 0 }, { type: "over" });
    } else {
      state.phase = "drained";
      state.drainTimer = NEXT_BALL_DELAY;
      events.push({ type: "drain", ballsLeft: state.balls });
    }
  }
  return events;
}

export const ballSaveActive = (state: PinballState) =>
  !state.saveUsed && state.phase === "rolling" && state.sinceLaunch < BALL_SAVE_SECONDS;
