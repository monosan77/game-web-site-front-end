// ミニゴルフのルール（React 非依存）。状態はそのまま書き換えて進める
import { collideCircleSegment, type Circle, type Segment } from "@/app/play/[slug]/_games/circlePhysics";
import {
  BALL_RADIUS,
  CHALLENGE_START_SPARE,
  CUP_CAPTURE_SPEED,
  CUP_PULL,
  CUP_RADIUS,
  HOLE_IN_ONE_POINTS,
  HOLE_IN_ONE_SPARE,
  HOLE_POINTS,
  MAX_DRAG,
  MAX_ROLL_SECONDS,
  MAX_SHOT_SPEED,
  MIN_DRAG,
  ROLL_DECEL,
  ROLL_DRAG,
  SLOPE_ACCEL,
  SPARE_FINISH_POINTS,
  STEP,
  STOP_SPEED,
  UNDER_PAR_POINTS,
  WALL_RESTITUTION,
} from "@/app/play/[slug]/_games/miniGolf/constants";
import type { Hole, Point, Rect } from "@/app/play/[slug]/_games/miniGolf/holes";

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
};

export type HoleEvent =
  | { type: "shot"; power: number }
  | { type: "wall"; impact: number }
  | { type: "lip" }
  | { type: "stop" }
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
  return [{ type: "shot", power }];
}

const inside = (area: Rect, x: number, y: number) =>
  x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;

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

// 1回分（STEP 秒）進める
export function step(state: HoleState): HoleEvent[] {
  const events: HoleEvent[] = [];
  const dt = STEP;
  const ball = state.ball;
  if (state.phase === "sunk") {
    state.sinkProgress = Math.min(1, state.sinkProgress + dt * 4);
    return events;
  }
  if (state.phase !== "rolling") return events;
  state.rollTime += dt;

  const slope = slopeAt(state.hole, ball.x, ball.y);
  ball.vx += slope.ax * dt;
  ball.vy += slope.ay * dt;

  // 転がる減速（向きは変えず、速さだけ減らす）
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    const slowed = Math.max(0, speed - (ROLL_DECEL + ROLL_DRAG * speed) * dt);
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

  // カップ: ゆっくり通ったら入る。速いと中心へ少し曲がって抜ける
  const cup = state.hole.cup;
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
