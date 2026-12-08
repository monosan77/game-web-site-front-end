// ミニゴルフのルール（React 非依存）。状態はそのまま書き換えて進める
import {
  collideCircleCircle,
  collideCircleSegment,
  type Circle,
  type Segment,
} from "@/app/play/[slug]/_games/circlePhysics";
import {
  BALL_RADIUS,
  BUMPER_KICK,
  BUMPER_RESTITUTION,
  CHALLENGE_START_SPARE,
  CUP_CAPTURE_SPEED,
  CUP_PULL,
  CUP_RADIUS,
  HOLE_IN_ONE_POINTS,
  HOLE_IN_ONE_SPARE,
  HOLE_POINTS,
  ICE_DECEL,
  ICE_DRAG,
  MAX_DRAG,
  MAX_ROLL_SECONDS,
  MAX_SHOT_SPEED,
  MIN_DRAG,
  ROLL_DECEL,
  ROLL_DRAG,
  SAND_DECEL,
  SAND_DRAG,
  SLOPE_ACCEL,
  SPARE_FINISH_POINTS,
  SPINNER_HALF_WIDTH,
  SPINNER_HUB_RADIUS,
  STEP,
  STOP_SPEED,
  UNDER_PAR_POINTS,
  WALL_RESTITUTION,
  WARP_RADIUS,
  WATER_PENALTY,
} from "@/app/play/[slug]/_games/miniGolf/constants";
import type { Hole, Mover, Point, Rect, Spinner, Zone } from "@/app/play/[slug]/_games/miniGolf/holes";

// aim: 打つのを待っている / rolling: 転がっている / sunk: カップに入った
export type HolePhase = "aim" | "rolling" | "sunk";

export type HoleState = {
  hole: Hole;
  segments: Segment[];
  ball: Circle;
  phase: HolePhase;
  strokes: number;
  // 打ってからの時間（秒）
  rollTime: number;
  // カップに沈んでいく見た目の進み（0〜1）
  sinkProgress: number;
  // ホールを始めてからの時間（秒）。動くブロック・回るバーはこれで動く（打つ前も進む）
  time: number;
  // 最後に打った場所（水に入ったら戻す）
  lastShot: Point;
};

export type HoleEvent =
  | { type: "shot"; power: number }
  | { type: "wall"; impact: number }
  | { type: "lip" }
  | { type: "stop" }
  | { type: "water"; x: number; y: number }
  | { type: "bumper"; x: number; y: number; r: number }
  | { type: "warp"; from: Point; to: Point }
  | { type: "sunk"; strokes: number };

function polygonSegments(points: Point[]): Segment[] {
  return points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
  });
}

// ホールの壁を、すべて線の集まりにする
export function holeSegments(hole: Hole): Segment[] {
  return [
    ...polygonSegments(hole.outline),
    ...(hole.blocks ?? []).flatMap(polygonSegments),
    ...(hole.walls ?? []).map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 })),
  ];
}

export function createHoleState(hole: Hole): HoleState {
  return {
    hole,
    segments: holeSegments(hole),
    ball: { x: hole.tee.x, y: hole.tee.y, vx: 0, vy: 0, r: BALL_RADIUS, angle: 0, spin: 0 },
    phase: "aim",
    strokes: 0,
    rollTime: 0,
    sinkProgress: 0,
    time: 0,
    lastShot: { ...hole.tee },
  };
}

// 引っぱった長さ（論理座標）から、打つ強さ（0〜1）を決める。短すぎるときは null（打たない）
export function shotPower(dragLength: number): number | null {
  if (dragLength < MIN_DRAG) return null;
  return Math.min(1, dragLength / MAX_DRAG);
}

// 打つ向き（dirX, dirY。長さは問わない）と強さ（0〜1）で打つ
export function shoot(state: HoleState, dirX: number, dirY: number, power: number): HoleEvent[] {
  const length = Math.hypot(dirX, dirY);
  if (state.phase !== "aim" || length === 0 || power <= 0) return [];
  const speed = Math.min(1, power) * MAX_SHOT_SPEED;
  state.ball.vx = (dirX / length) * speed;
  state.ball.vy = (dirY / length) * speed;
  state.phase = "rolling";
  state.strokes += 1;
  state.rollTime = 0;
  state.lastShot = { x: state.ball.x, y: state.ball.y };
  return [{ type: "shot", power }];
}

const inside = (area: Rect, x: number, y: number) =>
  x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;

export function insideZone(zone: Zone, x: number, y: number) {
  if (!zone.round) return inside(zone, x, y);
  const rx = zone.w / 2;
  const ry = zone.h / 2;
  const nx = (x - zone.x - rx) / rx;
  const ny = (y - zone.y - ry) / ry;
  return nx * nx + ny * ny <= 1;
}

const inAny = (zones: Zone[] | undefined, x: number, y: number) => (zones ?? []).some((z) => insideZone(z, x, y));

// 玉のいる場所の坂の加速（なければ 0）
export function slopeAt(hole: Hole, x: number, y: number) {
  let ax = 0;
  let ay = 0;
  for (const slope of hole.slopes ?? []) {
    if (!inside(slope.area, x, y)) continue;
    const length = Math.hypot(slope.dx, slope.dy) || 1;
    ax += (slope.dx / length) * SLOPE_ACCEL;
    ay += (slope.dy / length) * SLOPE_ACCEL;
  }
  return { ax, ay };
}

// 玉のいる場所の床の減速（砂 > 氷 > ふつう）
function floorAt(hole: Hole, x: number, y: number) {
  if (inAny(hole.sand, x, y)) return { decel: SAND_DECEL, drag: SAND_DRAG };
  if (inAny(hole.ice, x, y)) return { decel: ICE_DECEL, drag: ICE_DRAG };
  return { decel: ROLL_DECEL, drag: ROLL_DRAG };
}

// 動くブロックの、時刻 time でのずれと速さ
export function moverOffset(mover: Mover, time: number) {
  const w = (Math.PI * 2) / mover.period;
  const t = w * time + (mover.phase ?? 0) * Math.PI * 2;
  const s = Math.sin(t);
  const c = Math.cos(t) * w;
  return { x: mover.dx * s, y: mover.dy * s, vx: mover.dx * c, vy: mover.dy * c };
}

// 回るバーの、時刻 time での向き（rad）
export const spinnerAngle = (spinner: Spinner, time: number) => (spinner.angle ?? 0) + spinner.speed * time;

// 回るバーの腕（中心から先へ向かう線）
export function spinnerArms(spinner: Spinner, time: number): Segment[] {
  const base = spinnerAngle(spinner, time);
  const arms: Segment[] = [];
  for (let i = 0; i < spinner.arms; i++) {
    const a = base + (i * Math.PI * 2) / spinner.arms;
    arms.push({
      x1: spinner.x,
      y1: spinner.y,
      x2: spinner.x + Math.cos(a) * spinner.length,
      y2: spinner.y + Math.sin(a) * spinner.length,
    });
  }
  return arms;
}

// 動くもの（動くブロック・回るバー）に当てる。当たったら true
function collideMoving(state: HoleState, events: HoleEvent[]) {
  const { hole, ball, time } = state;
  let touched = false;
  for (const mover of hole.movers ?? []) {
    const offset = moverOffset(mover, time);
    const surfaceVelocity = () => ({ vx: offset.vx, vy: offset.vy });
    const block = mover.block;
    for (let i = 0; i < block.length; i++) {
      const p = block[i];
      const q = block[(i + 1) % block.length];
      const segment = { x1: p.x + offset.x, y1: p.y + offset.y, x2: q.x + offset.x, y2: q.y + offset.y };
      const hit = collideCircleSegment(ball, segment, {
        restitution: WALL_RESTITUTION,
        friction: 0.05,
        surfaceVelocity,
      });
      if (!hit) continue;
      touched = true;
      if (hit.impact > 60) events.push({ type: "wall", impact: hit.impact });
    }
  }
  for (const spinner of hole.spinners ?? []) {
    const surfaceVelocity = (x: number, y: number) => ({
      vx: -spinner.speed * (y - spinner.y),
      vy: spinner.speed * (x - spinner.x),
    });
    for (const arm of spinnerArms(spinner, time)) {
      const hit = collideCircleSegment(ball, arm, {
        restitution: WALL_RESTITUTION,
        friction: 0.05,
        thickness: SPINNER_HALF_WIDTH,
        surfaceVelocity,
      });
      if (!hit) continue;
      touched = true;
      if (hit.impact > 60) events.push({ type: "wall", impact: hit.impact });
    }
    const hub = collideCircleCircle(ball, spinner.x, spinner.y, SPINNER_HUB_RADIUS, WALL_RESTITUTION);
    if (hub) touched = true;
  }
  return touched;
}

// 1回分（STEP 秒）進める
export function step(state: HoleState): HoleEvent[] {
  const events: HoleEvent[] = [];
  const dt = STEP;
  const ball = state.ball;
  const hole = state.hole;
  state.time += dt;
  if (state.phase === "sunk") {
    state.sinkProgress = Math.min(1, state.sinkProgress + dt * 4);
    return events;
  }
  if (state.phase === "aim") {
    // 止まっている玉に、動くものが当たったら転がり出す（打数は増えない）
    if (collideMoving(state, events) && Math.hypot(ball.vx, ball.vy) > STOP_SPEED) {
      state.phase = "rolling";
      state.rollTime = 0;
    } else {
      ball.vx = 0;
      ball.vy = 0;
    }
    return events;
  }
  state.rollTime += dt;

  const slope = slopeAt(hole, ball.x, ball.y);
  ball.vx += slope.ax * dt;
  ball.vy += slope.ay * dt;

  // 転がる減速（向きは変えず、速さだけ減らす）
  const floor = floorAt(hole, ball.x, ball.y);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    const slowed = Math.max(0, speed - (floor.decel + floor.drag * speed) * dt);
    ball.vx *= slowed / speed;
    ball.vy *= slowed / speed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.angle += (Math.hypot(ball.vx, ball.vy) / ball.r) * dt;

  let touched = false;
  for (const segment of state.segments) {
    const hit = collideCircleSegment(ball, segment, { restitution: WALL_RESTITUTION, friction: 0.05 });
    if (!hit) continue;
    touched = true;
    if (hit.impact > 60) events.push({ type: "wall", impact: hit.impact });
  }
  if (collideMoving(state, events)) touched = true;

  for (const bumper of hole.bumpers ?? []) {
    const hit = collideCircleCircle(ball, bumper.x, bumper.y, bumper.r, BUMPER_RESTITUTION);
    if (!hit) continue;
    touched = true;
    // はじき出す速さの下限まで、外向きに足す
    const out = ball.vx * hit.nx + ball.vy * hit.ny;
    if (out < BUMPER_KICK) {
      ball.vx += (BUMPER_KICK - out) * hit.nx;
      ball.vy += (BUMPER_KICK - out) * hit.ny;
    }
    events.push({ type: "bumper", x: bumper.x, y: bumper.y, r: bumper.r });
  }

  // ワープ: 入口に入ったら、出口へ（向きと速さはそのまま）
  for (const warp of hole.warps ?? []) {
    if (Math.hypot(ball.x - warp.from.x, ball.y - warp.from.y) >= WARP_RADIUS) continue;
    ball.x = warp.to.x;
    ball.y = warp.to.y;
    events.push({ type: "warp", from: warp.from, to: warp.to });
    break;
  }

  // 水: 1打足して、打った場所に戻す
  if (inAny(hole.water, ball.x, ball.y)) {
    events.push({ type: "water", x: ball.x, y: ball.y });
    state.strokes += WATER_PENALTY;
    ball.x = state.lastShot.x;
    ball.y = state.lastShot.y;
    ball.vx = 0;
    ball.vy = 0;
    state.phase = "aim";
    events.push({ type: "stop" });
    return events;
  }

  // カップ: ゆっくり通ったら入る。速いと中心へ少し曲がって抜ける
  const cup = hole.cup;
  const dx = cup.x - ball.x;
  const dy = cup.y - ball.y;
  const distance = Math.hypot(dx, dy);
  const now = Math.hypot(ball.vx, ball.vy);
  if (distance < CUP_RADIUS) {
    if (now < CUP_CAPTURE_SPEED) {
      ball.x = cup.x;
      ball.y = cup.y;
      ball.vx = 0;
      ball.vy = 0;
      state.phase = "sunk";
      events.push({ type: "sunk", strokes: state.strokes });
      return events;
    }
    if (distance > 0.01) {
      ball.vx += (dx / distance) * CUP_PULL * dt;
      ball.vy += (dy / distance) * CUP_PULL * dt;
    }
    if (distance > CUP_RADIUS - 1) events.push({ type: "lip" });
  }

  // 止まる: 坂の上では、壁に押しつけられているときだけ止める
  const onSlope = slope.ax !== 0 || slope.ay !== 0;
  if ((now < STOP_SPEED && (!onSlope || touched)) || state.rollTime > MAX_ROLL_SECONDS) {
    ball.vx = 0;
    ball.vy = 0;
    state.phase = "aim";
    events.push({ type: "stop" });
  }
  return events;
}

// 打数での★（入れば1、規定打数以内で2、規定打数より少なければ3）
export function starsFor(strokes: number, par: number) {
  if (strokes < par) return 3;
  if (strokes <= par) return 2;
  return 1;
}

// 打数の呼び名
export function scoreName(strokes: number, par: number) {
  if (strokes === 1) return "ホールインワン！";
  const diff = strokes - par;
  if (diff <= -3) return "アルバトロス！";
  if (diff === -2) return "イーグル！";
  if (diff === -1) return "バーディー！";
  if (diff === 0) return "パー";
  if (diff === 1) return "ボギー";
  if (diff === 2) return "ダブルボギー";
  return `+${diff}`;
}

// チャレンジ（ランキング）モード: 1番から順に回り、持ち打数の余裕がなくなったら終わり
export type Challenge = {
  holeIndex: number;
  // 余裕（規定打数より多く打てる数）
  spare: number;
  score: number;
};

export function createChallenge(): Challenge {
  return { holeIndex: 0, spare: CHALLENGE_START_SPARE, score: 0 };
}

// このホールで、あと何打打てるか
export const shotsLeft = (challenge: Challenge, state: HoleState) => challenge.spare + state.hole.par - state.strokes;

// カップに入ったときの点と余裕の増減
export function holeResult(strokes: number, par: number) {
  const holeInOne = strokes === 1;
  const points = HOLE_POINTS + Math.max(0, par - strokes) * UNDER_PAR_POINTS + (holeInOne ? HOLE_IN_ONE_POINTS : 0);
  const spareChange = par - strokes + (holeInOne ? HOLE_IN_ONE_SPARE : 0);
  return { points, spareChange };
}

export function finishHole(challenge: Challenge, strokes: number, par: number) {
  const result = holeResult(strokes, par);
  challenge.score += result.points;
  challenge.spare += result.spareChange;
  challenge.holeIndex += 1;
  return result;
}

// 全ホールを回り切ったときのおまけ
export const finishBonus = (challenge: Challenge) => Math.max(0, challenge.spare) * SPARE_FINISH_POINTS;
