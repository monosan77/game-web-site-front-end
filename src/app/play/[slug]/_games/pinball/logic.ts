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
  HOLE_EJECT_SPEED,
  HOLE_HOLD,
  HOLE_LOCKS_FOR_MULTIBALL,
  HOLE_POINTS,
  ITEM_BONUS_POINTS,
  ITEM_DOUBLE_SECONDS,
  ITEM_FIRST_DELAY,
  ITEM_INTERVAL,
  ITEM_KINDS,
  ITEM_LIFE,
  ITEM_RESTITUTION,
  ITEM_SAVE_SECONDS,
  ITEM_SENSOR_RADIUS,
  ITEM_SOLID_RADIUS,
  JACKPOT_POINTS,
  MAX_BALLS_ON_TABLE,
  MAX_MULTIPLIER,
  MAX_SPEED,
  MULTIBALL_SAVE_SECONDS,
  NEXT_BALL_DELAY,
  PLUNGER_CHARGE_TIME,
  PLUNGER_MAX_SPEED,
  PLUNGER_MIN_SPEED,
  SLING_KICK,
  SLING_POINTS,
  SPINNER_DRAG,
  SPINNER_KICK,
  SPINNER_POINTS,
  STEP,
  TARGET_POINTS,
  WALL_RESTITUTION,
  type ItemKind,
} from "@/app/play/[slug]/_games/pinball/constants";
import {
  BUMPERS,
  HOLE,
  ITEM_SPOTS,
  LANE_LEFT,
  LANE_RADIUS,
  LANES,
  LEFT_PIVOT,
  PLUNGER_X,
  PLUNGER_Y,
  RIGHT_PIVOT,
  SLINGS,
  SPINNER,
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

export type Ball = Circle & {
  // 玉がレーンの上にいたか（通り抜けた瞬間だけ点灯させる）
  insideLane: boolean[];
  // 穴に止まっている残り時間（秒）。0 なら動いている
  hold: number;
  // 打ち出してからの時間（秒）。打ち出しレーンに戻ったかの判定に使う
  sinceLaunch: number;
  // 1回で取れるアイテムに重なっていたか
  onItem: boolean;
};

export type Item = {
  kind: ItemKind;
  x: number;
  y: number;
  // 残りの当てる回数と、最初の回数
  hitsLeft: number;
  hits: number;
  // 消えるまでの残り（秒）と、出てからの時間
  life: number;
  age: number;
};

// ready: 打ち出しレーンで止まっている / rolling: 台の上 / drained: 落ちて次の玉を待っている / over: 終わり
export type BallPhase = "ready" | "rolling" | "drained" | "over";

export type PinballState = {
  phase: BallPhase;
  // 台の上の玉（ready のときは打ち出しレーンの1つだけ）
  balls: Ball[];
  flippers: [Flipper, Flipper];
  // 残りの玉（今の玉を含む）
  ballsLeft: number;
  // 打ち出しを押している時間（秒）。押していなければ null
  charge: number | null;
  // ボールセーブの残り（秒）と、打ち出したときのボールセーブを使ったか
  saveTimer: number;
  saveUsed: boolean;
  // 上のレーンでそろえた倍率と、アイテムの得点2倍の残り（秒）
  multiplier: number;
  doubleTimer: number;
  lanes: boolean[];
  targets: boolean[];
  // 穴に入れた回数（マルチボールまで）
  locks: number;
  // スピナーの角度と回る速さ（rad/s）
  spinnerAngle: number;
  spinnerSpeed: number;
  item: Item | null;
  // 次のアイテムが出るまで（秒）
  itemTimer: number;
  score: number;
  // 次の玉を出すまでの残り（秒）
  drainTimer: number;
  // 当たったものごとの、続けて点が入らない残り時間と、光らせる残り時間
  cooldowns: Record<string, number>;
  flashes: Record<string, number>;
  // アイテムの出る場所・種類を決める乱数の種
  seed: number;
};

export type PinballEvent =
  | { type: "bumper"; index: number; x: number; y: number; points: number }
  | { type: "sling"; index: number; x: number; y: number; points: number }
  | { type: "target"; index: number; x: number; y: number; points: number }
  | { type: "allTargets"; points: number }
  | { type: "lane"; index: number }
  | { type: "multiplier"; multiplier: number }
  | { type: "spinner"; points: number }
  | { type: "hole"; x: number; y: number; points: number; locks: number }
  | { type: "jackpot"; x: number; y: number; points: number }
  | { type: "eject" }
  | { type: "multiball" }
  | { type: "multiballEnd" }
  | { type: "itemSpawn"; kind: ItemKind; x: number; y: number }
  | { type: "itemHit"; kind: ItemKind; x: number; y: number; hitsLeft: number }
  | { type: "item"; kind: ItemKind; x: number; y: number; points: number }
  | { type: "itemExpire"; kind: ItemKind; x: number; y: number }
  | { type: "doubleEnd" }
  | { type: "flip"; side: Side }
  | { type: "launch"; power: number }
  | { type: "wall"; impact: number }
  | { type: "save" }
  | { type: "drain"; ballsLeft: number }
  | { type: "over" };

function newBall(): Ball {
  return {
    x: PLUNGER_X,
    y: PLUNGER_Y,
    vx: 0,
    vy: 0,
    r: BALL_RADIUS,
    angle: 0,
    spin: 0,
    insideLane: LANES.map(() => false),
    hold: 0,
    sinceLaunch: 0,
    onItem: false,
  };
}

function placeBall(state: PinballState) {
  state.balls = [newBall()];
  state.phase = "ready";
  state.charge = null;
}

export function createInitialState(seed = Date.now()): PinballState {
  const state: PinballState = {
    phase: "ready",
    balls: [newBall()],
    flippers: [
      { side: "left", angle: FLIPPER_REST_ANGLE, speed: 0, pressed: false },
      { side: "right", angle: FLIPPER_REST_ANGLE, speed: 0, pressed: false },
    ],
    ballsLeft: BALLS,
    charge: null,
    saveTimer: 0,
    saveUsed: false,
    multiplier: 1,
    doubleTimer: 0,
    lanes: LANES.map(() => false),
    targets: TARGETS.map(() => true),
    locks: 0,
    spinnerAngle: 0,
    spinnerSpeed: 0,
    item: null,
    itemTimer: ITEM_FIRST_DELAY,
    score: 0,
    drainTimer: 0,
    cooldowns: {},
    flashes: {},
    seed: Math.floor(Math.abs(seed)) % 4294967296,
  };
  placeBall(state);
  return state;
}

function random(state: PinballState) {
  state.seed = (state.seed * 1664525 + 1013904223) % 4294967296;
  return state.seed / 4294967296;
}

export const isMultiball = (state: PinballState) => state.balls.length >= 2;

// 今かかっている倍率（レーンの倍率 × マルチボール × 得点2倍）
export const scoreMultiplier = (state: PinballState) =>
  state.multiplier * (isMultiball(state) ? 2 : 1) * (state.doubleTimer > 0 ? 2 : 1);

export const isSolidItem = (item: Item) => item.hits > 1;
export const itemRadius = (item: Item) => (isSolidItem(item) ? ITEM_SOLID_RADIUS : ITEM_SENSOR_RADIUS);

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
  const ball = state.balls[0];
  ball.vy = -(PLUNGER_MIN_SPEED + (PLUNGER_MAX_SPEED - PLUNGER_MIN_SPEED) * power);
  ball.sinceLaunch = 0;
  state.phase = "rolling";
  if (!state.saveUsed) state.saveTimer = Math.max(state.saveTimer, BALL_SAVE_SECONDS);
  return [{ type: "launch", power }];
}

function addPoints(state: PinballState, base: number) {
  const points = base * scoreMultiplier(state);
  state.score += points;
  return points;
}

function ready(state: PinballState, key: string) {
  if ((state.cooldowns[key] ?? 0) > 0) return false;
  state.cooldowns[key] = HIT_COOLDOWN;
  state.flashes[key] = 0.2;
  return true;
}

// 打ち出しレーンから、いちばん強く自動で打ち出す（マルチボールで増えた玉・マルチボール中のセーブ）
function autoLaunch(state: PinballState) {
  const ball = newBall();
  ball.vy = -PLUNGER_MAX_SPEED;
  state.balls.push(ball);
}

function startMultiball(state: PinballState, events: PinballEvent[]) {
  if (state.balls.length >= MAX_BALLS_ON_TABLE) return;
  autoLaunch(state);
  state.saveTimer = Math.max(state.saveTimer, MULTIBALL_SAVE_SECONDS);
  events.push({ type: "multiball" });
}

function moveFlipper(flipper: Flipper, dt: number) {
  const target = flipper.pressed ? FLIPPER_UP_ANGLE : FLIPPER_REST_ANGLE;
  const speed = flipper.pressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED;
  const previous = flipper.angle;
  if (flipper.angle > target) flipper.angle = Math.max(target, flipper.angle - speed * dt);
  else flipper.angle = Math.min(target, flipper.angle + speed * dt);
  flipper.speed = (flipper.angle - previous) / dt;
}

function collideFlipper(ball: Ball, flipper: Flipper) {
  const segment = flipperSegment(flipper);
  const pivot = { x: segment.x1, y: segment.y1 };
  // 左右反転を戻した、台の上での回る速さ
  const omega = flipper.side === "left" ? flipper.speed : -flipper.speed;
  collideCircleSegment(ball, segment, {
    thickness: FLIPPER_THICKNESS,
    restitution: FLIPPER_RESTITUTION,
    friction: 0.05,
    surfaceVelocity: (x, y) => ({ vx: -omega * (y - pivot.y), vy: omega * (x - pivot.x) }),
  });
}

// 玉どうしの当たり（同じ重さ）
function collideBalls(a: Ball, b: Ball) {
  if (a.hold > 0 || b.hold > 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.r + b.r;
  const distanceSq = dx * dx + dy * dy;
  if (distanceSq >= reach * reach) return;
  const distance = Math.sqrt(distanceSq) || 0.0001;
  const nx = dx / distance;
  const ny = dy / distance;
  const overlap = (reach - distance) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const impulse = (-(1 + 0.9) * vn) / 2;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
}

function limitSpeed(ball: Circle) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed;
    ball.vy *= MAX_SPEED / speed;
  }
}

function chooseItemKind(state: PinballState): ItemKind {
  const kinds = (Object.keys(ITEM_KINDS) as ItemKind[]).filter((kind) => kind !== "multi" || !isMultiball(state));
  const total = kinds.reduce((sum, kind) => sum + ITEM_KINDS[kind].weight, 0);
  let pick = random(state) * total;
  for (const kind of kinds) {
    pick -= ITEM_KINDS[kind].weight;
    if (pick < 0) return kind;
  }
  return kinds[kinds.length - 1];
}

// アイテムを出す。玉と重なる場所には出さない（どこも重なるなら少し待つ）
function spawnItem(state: PinballState, events: PinballEvent[]) {
  const spots = ITEM_SPOTS.filter((spot) =>
    state.balls.every((ball) => Math.hypot(ball.x - spot.x, ball.y - spot.y) > ITEM_SOLID_RADIUS + ball.r + 8),
  );
  if (spots.length === 0) {
    state.itemTimer = 1;
    return;
  }
  const spot = spots[Math.floor(random(state) * spots.length)];
  const kind = chooseItemKind(state);
  const hits = ITEM_KINDS[kind].hits;
  state.item = { kind, x: spot.x, y: spot.y, hitsLeft: hits, hits, life: ITEM_LIFE, age: 0 };
  state.itemTimer = ITEM_INTERVAL;
  events.push({ type: "itemSpawn", kind, x: spot.x, y: spot.y });
}

function collectItem(state: PinballState, item: Item, events: PinballEvent[]) {
  state.item = null;
  let points = 0;
  switch (item.kind) {
    case "bonus":
      points = addPoints(state, ITEM_BONUS_POINTS);
      break;
    case "save":
      state.saveTimer = Math.max(state.saveTimer, ITEM_SAVE_SECONDS);
      break;
    case "double":
      state.doubleTimer = ITEM_DOUBLE_SECONDS;
      break;
    case "multi":
      startMultiball(state, events);
      break;
  }
  events.push({ type: "item", kind: item.kind, x: item.x, y: item.y, points });
}

function updateItem(state: PinballState, ball: Ball, events: PinballEvent[]) {
  const item = state.item;
  if (!item) return;
  if (!isSolidItem(item)) {
    // 1回で取れるアイテム: 玉が重なったら取る
    const inside = Math.hypot(ball.x - item.x, ball.y - item.y) < ITEM_SENSOR_RADIUS + ball.r;
    if (inside && !ball.onItem) collectItem(state, item, events);
    ball.onItem = inside;
    return;
  }
  // 何回も当てるアイテム: 玉がはね返る。勢いよく当たるたびに1回と数える
  const hit = collideCircleCircle(ball, item.x, item.y, ITEM_SOLID_RADIUS, ITEM_RESTITUTION);
  if (!hit || hit.impact < 40 || !ready(state, "item")) return;
  item.hitsLeft -= 1;
  if (item.hitsLeft <= 0) collectItem(state, item, events);
  else events.push({ type: "itemHit", kind: item.kind, x: hit.x, y: hit.y, hitsLeft: item.hitsLeft });
}

// 台の上の玉を1つ、STEP 秒進める。落ちたら true
function moveBall(state: PinballState, ball: Ball, events: PinballEvent[]): boolean {
  const dt = STEP;
  if (ball.hold > 0) {
    ball.hold -= dt;
    if (ball.hold <= 0) {
      // 穴から左下へ打ち出す
      ball.hold = 0;
      ball.vx = -HOLE_EJECT_SPEED;
      ball.vy = HOLE_EJECT_SPEED * 0.35;
      ball.x = HOLE.x - HOLE.r - 2;
      events.push({ type: "eject" });
    }
    return false;
  }

  ball.sinceLaunch += dt;
  const previousY = ball.y;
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

  updateItem(state, ball, events);

  for (const flipper of state.flippers) collideFlipper(ball, flipper);

  // 上のレーン: 通り抜けたら点灯。3つそろったら倍率を上げて消す
  LANES.forEach((lane, index) => {
    const inside = Math.hypot(ball.x - lane.x, ball.y - lane.y) < LANE_RADIUS;
    if (inside && !ball.insideLane[index] && !state.lanes[index]) {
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
    ball.insideLane[index] = inside;
  });

  // スピナー: 玉の中心が板の線を横切ったら、縦の速さに応じて回す
  if (
    ball.x > SPINNER.x1 &&
    ball.x < SPINNER.x2 &&
    (previousY - SPINNER.y) * (ball.y - SPINNER.y) <= 0 &&
    previousY !== ball.y
  ) {
    const kick = Math.abs(ball.vy) * SPINNER_KICK;
    state.spinnerSpeed = Math.max(Math.abs(state.spinnerSpeed), kick) * Math.sign(ball.vy || 1);
  }

  // 穴: 玉の中心が入ったら吸い込んで止める
  if (Math.hypot(ball.x - HOLE.x, ball.y - HOLE.y) < HOLE.r) {
    ball.x = HOLE.x;
    ball.y = HOLE.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.hold = HOLE_HOLD;
    state.flashes.hole = HOLE_HOLD;
    if (isMultiball(state)) {
      events.push({ type: "jackpot", x: HOLE.x, y: HOLE.y, points: addPoints(state, JACKPOT_POINTS) });
    } else {
      state.locks += 1;
      const points = addPoints(state, HOLE_POINTS);
      events.push({ type: "hole", x: HOLE.x, y: HOLE.y, points, locks: state.locks });
      if (state.locks >= HOLE_LOCKS_FOR_MULTIBALL) {
        state.locks = 0;
        startMultiball(state, events);
      }
    }
  }

  return ball.y - ball.r > FIELD_HEIGHT;
}

// 1回分（STEP 秒）進める
export function step(state: PinballState): PinballEvent[] {
  const events: PinballEvent[] = [];
  const dt = STEP;
  for (const key of Object.keys(state.cooldowns)) state.cooldowns[key] = Math.max(0, state.cooldowns[key] - dt);
  for (const key of Object.keys(state.flashes)) state.flashes[key] = Math.max(0, state.flashes[key] - dt);
  for (const flipper of state.flippers) moveFlipper(flipper, dt);
  spinSpinner(state, events);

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

  // ボールセーブ・得点2倍・アイテムの時間は、台の上に玉があるときだけ進める
  state.saveTimer = Math.max(0, state.saveTimer - dt);
  if (state.doubleTimer > 0) {
    state.doubleTimer = Math.max(0, state.doubleTimer - dt);
    if (state.doubleTimer === 0) events.push({ type: "doubleEnd" });
  }
  updateItemTimers(state, events);

  const drained: Ball[] = [];
  for (const ball of state.balls) if (moveBall(state, ball, events)) drained.push(ball);
  for (let i = 0; i < state.balls.length; i++) {
    for (let j = i + 1; j < state.balls.length; j++) collideBalls(state.balls[i], state.balls[j]);
  }

  // 打ち出しレーンに戻って止まったら、もう一度打ち出せる（マルチボール中は自動で打ち出す）
  for (const ball of state.balls) {
    if (ball.x > LANE_LEFT && ball.y > PLUNGER_Y - 2 && Math.abs(ball.vy) < 30 && ball.sinceLaunch > 0.3) {
      ball.x = PLUNGER_X;
      ball.y = PLUNGER_Y;
      ball.vx = 0;
      ball.vy = 0;
      if (state.balls.length > 1) {
        ball.vy = -PLUNGER_MAX_SPEED;
        ball.sinceLaunch = 0;
      } else {
        state.phase = "ready";
        return events;
      }
    }
  }

  for (const ball of drained) drain(state, ball, events);
  return events;
}

function spinSpinner(state: PinballState, events: PinballEvent[]) {
  if (state.spinnerSpeed === 0) return;
  const dt = STEP;
  const before = Math.floor(state.spinnerAngle / Math.PI);
  state.spinnerAngle += state.spinnerSpeed * dt;
  const after = Math.floor(state.spinnerAngle / Math.PI);
  // 半回転するごとに点
  if (before !== after && state.phase === "rolling")
    events.push({ type: "spinner", points: addPoints(state, SPINNER_POINTS) });
  state.spinnerSpeed *= Math.exp(-SPINNER_DRAG * dt);
  if (Math.abs(state.spinnerSpeed) < 1.5) state.spinnerSpeed = 0;
}

function updateItemTimers(state: PinballState, events: PinballEvent[]) {
  const dt = STEP;
  const item = state.item;
  // 次のアイテムまでの時間は、前のアイテムが出ている間も進める（出てから次が出るまで ITEM_INTERVAL 秒）
  state.itemTimer -= dt;
  if (item) {
    item.age += dt;
    item.life -= dt;
    if (item.life <= 0) {
      state.item = null;
      events.push({ type: "itemExpire", kind: item.kind, x: item.x, y: item.y });
    }
    return;
  }
  if (state.itemTimer <= 0) spawnItem(state, events);
}

function drain(state: PinballState, ball: Ball, events: PinballEvent[]) {
  state.balls = state.balls.filter((other) => other !== ball);
  if (state.balls.length > 0) {
    // マルチボール中に1つ落ちた。ボールセーブ中なら打ち出しレーンから戻す
    if (state.saveTimer > 0) {
      autoLaunch(state);
      events.push({ type: "save" });
    } else if (state.balls.length === 1) {
      events.push({ type: "multiballEnd" });
    }
    return;
  }
  if (state.saveTimer > 0) {
    state.saveTimer = 0;
    state.saveUsed = true;
    placeBall(state);
    events.push({ type: "save" });
    return;
  }
  state.ballsLeft -= 1;
  state.multiplier = 1;
  state.doubleTimer = 0;
  state.saveUsed = false;
  if (state.item) {
    events.push({ type: "itemExpire", kind: state.item.kind, x: state.item.x, y: state.item.y });
    state.item = null;
  }
  if (state.ballsLeft <= 0) {
    state.phase = "over";
    events.push({ type: "drain", ballsLeft: 0 }, { type: "over" });
  } else {
    state.phase = "drained";
    state.drainTimer = NEXT_BALL_DELAY;
    events.push({ type: "drain", ballsLeft: state.ballsLeft });
  }
}

export const ballSaveActive = (state: PinballState) => state.saveTimer > 0 && state.phase === "rolling";
