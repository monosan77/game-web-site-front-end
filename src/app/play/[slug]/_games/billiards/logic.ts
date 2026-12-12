// ビリヤードのルールと物理（React 非依存）。座標はプレイ面（クッションの内側）の左上が原点、y は下向き
import { closestPointOnSegment, collideCircleSegment, type Segment } from "@/app/play/[slug]/_games/circlePhysics";
import {
  BALL_POINTS,
  BALL_RADIUS,
  BALL_RESTITUTION,
  CORNER_MOUTH,
  CUSHION_FRICTION,
  CUSHION_RESTITUTION,
  FOOT_SPOT,
  HEAD_SPOT,
  FOUL_PENALTY,
  MAX_MULTIPLIER,
  MAX_SHOT_SPEED,
  MIN_POCKET_SCALE,
  MIN_SHOT_SPEED,
  POCKET_CAPTURE,
  POCKET_SHRINK_PER_RACK,
  RACK_BONUS,
  ROLL_DECEL,
  ROLL_DRAG,
  SHOTS,
  SIDE_MOUTH,
  STEP,
  STOP_SPEED,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "@/app/play/[slug]/_games/billiards/constants";

const R = BALL_RADIUS;
export const CUE = 0;
export const OBJECT_BALLS = 15;
// 1打がこの時間を過ぎても止まらなければ、止める（念のため）
const MAX_SHOT_SECONDS = 25;

// r は円と線の当たり（collideCircleSegment）が使う半径
export type Ball = { id: number; x: number; y: number; vx: number; vy: number; r: number; pocketed: boolean };
// capture: 玉の中心がこの距離に入ったら落ちる / radius: 描く大きさ
export type Pocket = { x: number; y: number; capture: number; radius: number };
export type Table = { cushions: Segment[]; pockets: Pocket[]; scale: number };

export type Phase = "aim" | "rolling" | "over";

export type BilliardsState = {
  balls: Ball[];
  table: Table;
  phase: Phase;
  rack: number;
  // 残りの打数
  shotsLeft: number;
  // 続けて落とせた打数（倍率のもと）
  chain: number;
  score: number;
  // ラックの最初の1打（ブレイク）
  isBreak: boolean;
  // 今の打で落ちた玉と、手玉を落としたか
  shotPocketed: number[];
  shotTime: number;
  // 今の打で、手玉が的玉に当たったか
  cueHit: boolean;
};

export type BilliardsEvent =
  | { type: "shot"; power: number }
  | { type: "clack"; x: number; y: number; impact: number }
  | { type: "cushion"; impact: number }
  | { type: "pocket"; id: number; x: number; y: number }
  // 打が終わったときの判定
  | { type: "score"; points: number; multiplier: number; count: number }
  // ミス（ファウル）: 手玉を落とした・どの玉にも当てられなかった
  | { type: "miss"; reason: "scratch" | "noHit" }
  // 当てたが1個も落とせなかった（ミスにはしない。倍率が ×1 に戻る）
  | { type: "empty"; chainLost: boolean }
  | { type: "rack"; bonus: number; rack: number }
  | { type: "over" };

// ラックが進むほどポケットを小さくする
export function pocketScale(rack: number): number {
  return Math.max(MIN_POCKET_SCALE, 1 - (rack - 1) * POCKET_SHRINK_PER_RACK);
}

// クッション（線）とポケットを作る。ポケットの口の幅は玉の直径 × CORNER_MOUTH / SIDE_MOUTH × scale
export function createTable(scale = 1): Table {
  const W = TABLE_WIDTH;
  const H = TABLE_HEIGHT;
  // 角のポケット: 口を斜め 45° に開けるため、クッションは角からこの距離で切る
  const corner = (CORNER_MOUTH * 2 * R * scale) / Math.SQRT2;
  const sideHalf = SIDE_MOUTH * R * scale;
  // ポケットの奥へ向かう口の壁（ジョー）の長さ
  const jaw = R * 1.6;
  const cushions: Segment[] = [];
  const add = (x1: number, y1: number, x2: number, y2: number) => cushions.push({ x1, y1, x2, y2 });

  // 上と下のクッション（角のポケットの間）
  for (const y of [0, H]) {
    const out = y === 0 ? -1 : 1;
    add(corner, y, W - corner, y);
    add(corner, y, corner - jaw * 0.7, y + out * jaw);
    add(W - corner, y, W - corner + jaw * 0.7, y + out * jaw);
  }
  // 左と右のクッション（角と真ん中のポケットの間で2本ずつ）
  for (const x of [0, W]) {
    const out = x === 0 ? -1 : 1;
    add(x, corner, x, H / 2 - sideHalf);
    add(x, H / 2 + sideHalf, x, H - corner);
    add(x, corner, x + out * jaw, corner - jaw * 0.7);
    add(x, H - corner, x + out * jaw, H - corner + jaw * 0.7);
    add(x, H / 2 - sideHalf, x + out * jaw, H / 2 - sideHalf + jaw * 0.35);
    add(x, H / 2 + sideHalf, x + out * jaw, H / 2 + sideHalf - jaw * 0.35);
  }

  const capture = POCKET_CAPTURE * R * scale;
  const cornerOffset = R * 0.3;
  const sideOffset = R * 0.45;
  const radius = R * 1.9 * scale;
  const pockets: Pocket[] = [
    { x: -cornerOffset, y: -cornerOffset, capture, radius },
    { x: W + cornerOffset, y: -cornerOffset, capture, radius },
    { x: -sideOffset, y: H / 2, capture, radius },
    { x: W + sideOffset, y: H / 2, capture, radius },
    { x: -cornerOffset, y: H + cornerOffset, capture, radius },
    { x: W + cornerOffset, y: H + cornerOffset, capture, radius },
  ];
  return { cushions, pockets, scale };
}

// 三角形の並び（先頭から1列ずつ）。8 番は真ん中
const RACK_ORDER = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];

// 的玉 15 個を、フットスポットを先頭にした三角形に並べる（先頭は手玉の側＝下）
export function rackBalls(): Ball[] {
  const balls: Ball[] = [];
  const gap = 0.15;
  let index = 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      balls.push({
        id: RACK_ORDER[index++],
        x: FOOT_SPOT.x + (i - row / 2) * (2 * R + gap),
        y: FOOT_SPOT.y - row * (2 * R + gap) * (Math.sqrt(3) / 2),
        vx: 0,
        vy: 0,
        r: R,
        pocketed: false,
      });
    }
  }
  return balls;
}

const overlapsAny = (balls: Ball[], x: number, y: number, except: number) =>
  balls.some((ball) => ball.id !== except && !ball.pocketed && Math.hypot(ball.x - x, ball.y - y) < 2 * R + 1);

// 手玉をヘッドスポットに置く。ほかの玉と重なるなら、近くの空いている場所を探す
function placeCue(balls: Ball[]): void {
  const cue = balls.find((ball) => ball.id === CUE)!;
  cue.vx = 0;
  cue.vy = 0;
  cue.pocketed = false;
  for (let ring = 0; ring < 40; ring++) {
    const candidates =
      ring === 0
        ? [HEAD_SPOT]
        : Array.from({ length: 12 }, (_, i) => ({
            x: HEAD_SPOT.x + Math.cos((i / 12) * Math.PI * 2) * ring * R,
            y: HEAD_SPOT.y + Math.sin((i / 12) * Math.PI * 2) * ring * R,
          }));
    for (const point of candidates) {
      const inside = point.x > R && point.x < TABLE_WIDTH - R && point.y > R && point.y < TABLE_HEIGHT - R;
      if (inside && !overlapsAny(balls, point.x, point.y, CUE)) {
        cue.x = point.x;
        cue.y = point.y;
        return;
      }
    }
  }
}

export function createInitialState(): BilliardsState {
  const balls = [{ id: CUE, x: HEAD_SPOT.x, y: HEAD_SPOT.y, vx: 0, vy: 0, r: R, pocketed: false }, ...rackBalls()];
  return {
    balls,
    table: createTable(pocketScale(1)),
    phase: "aim",
    rack: 1,
    shotsLeft: SHOTS,
    chain: 0,
    score: 0,
    isBreak: true,
    shotPocketed: [],
    shotTime: 0,
    cueHit: false,
  };
}

export const multiplierFor = (chain: number) => Math.max(1, Math.min(MAX_MULTIPLIER, chain));

// 強さ（0〜1）から手玉の速さ。弱いところを細かく調整できるよう、少し曲げる
export function shotSpeed(power: number): number {
  const p = Math.max(0, Math.min(1, power));
  return MIN_SHOT_SPEED + (MAX_SHOT_SPEED - MIN_SHOT_SPEED) * p ** 1.4;
}

export function cueBall(state: BilliardsState): Ball {
  return state.balls.find((ball) => ball.id === CUE)!;
}

// 手玉を angle（ラジアン。0 が右、y は下向き）の向きに、強さ power（0〜1）で打つ
export function shoot(state: BilliardsState, angle: number, power: number): BilliardsEvent[] {
  if (state.phase !== "aim" || power <= 0) return [];
  const cue = cueBall(state);
  const speed = shotSpeed(power);
  cue.vx = Math.cos(angle) * speed;
  cue.vy = Math.sin(angle) * speed;
  state.phase = "rolling";
  state.shotPocketed = [];
  state.shotTime = 0;
  state.cueHit = false;
  return [{ type: "shot", power }];
}

// 玉どうしの当たり（同じ重さ）。重なっていたら、ちょうど触れた瞬間まで時間を戻して、そこでの向きで跳ね返す。
// めり込んだ位置で向きを決めると、速い玉を薄く当てたときに的玉の進む向きが数度ずれ、狙っても入らなかった
function collideBalls(a: Ball, b: Ball, events: BilliardsEvent[]): boolean {
  let px = b.x - a.x;
  let py = b.y - a.y;
  const reachSq = 4 * R * R;
  if (px * px + py * py >= reachSq) return false;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const speedSq = rvx * rvx + rvy * rvy;
  const along = px * rvx + py * rvy;
  let back = 0;
  if (along < 0 && speedSq > 0) {
    // |p − v·s| = 2R となる s（戻す時間）。重なっているので正の解が1つある
    const disc = along * along - speedSq * (px * px + py * py - reachSq);
    back = Math.min(STEP * 2, (along + Math.sqrt(Math.max(0, disc))) / speedSq);
    a.x -= a.vx * back;
    a.y -= a.vy * back;
    b.x -= b.vx * back;
    b.y -= b.vy * back;
    px = b.x - a.x;
    py = b.y - a.y;
  }
  const distance = Math.hypot(px, py) || 0.0001;
  const nx = px / distance;
  const ny = py / distance;
  // それでも重なっている分（止まっている玉どうし）は、半分ずつ押し戻す
  const overlap = Math.max(0, (2 * R - distance) / 2);
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const impulse = (-(1 + BALL_RESTITUTION) * vn) / 2;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
    events.push({ type: "clack", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, impact: -vn });
  }
  // 戻した時間の分だけ、新しい速さで進める
  a.x += a.vx * back;
  a.y += a.vy * back;
  b.x += b.vx * back;
  b.y += b.vy * back;
  return true;
}

const isMoving = (ball: Ball) => !ball.pocketed && (ball.vx !== 0 || ball.vy !== 0);

// 物理を STEP 秒だけ進める（rolling のときだけ）。止まったら打の判定をする
export function step(state: BilliardsState): BilliardsEvent[] {
  if (state.phase !== "rolling") return [];
  const events: BilliardsEvent[] = [];
  const dt = STEP;
  const balls = state.balls;
  state.shotTime += dt;

  for (const ball of balls) {
    if (!isMoving(ball)) continue;
    const speed = Math.hypot(ball.vx, ball.vy);
    const next = speed - ROLL_DECEL * dt - speed * ROLL_DRAG * dt;
    if (next < STOP_SPEED) {
      ball.vx = 0;
      ball.vy = 0;
      continue;
    }
    ball.vx *= next / speed;
    ball.vy *= next / speed;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
  }

  for (let i = 0; i < balls.length; i++) {
    if (balls[i].pocketed) continue;
    for (let j = i + 1; j < balls.length; j++) {
      if (balls[j].pocketed || !collideBalls(balls[i], balls[j], events)) continue;
      if (balls[i].id === CUE || balls[j].id === CUE) state.cueHit = true;
    }
  }

  for (const ball of balls) {
    if (ball.pocketed) continue;
    for (const cushion of state.table.cushions) {
      const hit = collideCircleSegment(ball, cushion, {
        restitution: CUSHION_RESTITUTION,
        friction: CUSHION_FRICTION,
      });
      if (hit && hit.impact > 30) events.push({ type: "cushion", impact: hit.impact });
    }
    // ポケットに入った（口から台の外へ出たものも落ちたことにする）
    const pocket = state.table.pockets.find((p) => Math.hypot(ball.x - p.x, ball.y - p.y) < p.capture);
    const outside = ball.x < -R || ball.x > TABLE_WIDTH + R || ball.y < -R || ball.y > TABLE_HEIGHT + R;
    if (pocket || outside) {
      const target = pocket ?? nearestPocket(state.table, ball.x, ball.y);
      ball.pocketed = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.x = target.x;
      ball.y = target.y;
      state.shotPocketed.push(ball.id);
      events.push({ type: "pocket", id: ball.id, x: target.x, y: target.y });
    }
  }

  // 止まった玉どうしがわずかに重なったまま動き出さないよう、止まっていても重なりは上で直している
  const stopped = !balls.some(isMoving) || state.shotTime > MAX_SHOT_SECONDS;
  if (stopped) {
    for (const ball of balls) {
      ball.vx = 0;
      ball.vy = 0;
    }
    events.push(...finishShot(state));
  }
  return events;
}

function nearestPocket(table: Table, x: number, y: number): Pocket {
  let best = table.pockets[0];
  for (const pocket of table.pockets) {
    if (Math.hypot(pocket.x - x, pocket.y - y) < Math.hypot(best.x - x, best.y - y)) best = pocket;
  }
  return best;
}

// 打が終わったときの判定（点数・ミス・ラッククリア）
function finishShot(state: BilliardsState): BilliardsEvent[] {
  const events: BilliardsEvent[] = [];
  const scratch = state.shotPocketed.includes(CUE);
  const count = state.shotPocketed.filter((id) => id !== CUE).length;
  state.isBreak = false;

  if (scratch || !state.cueHit) {
    // ファウル（手玉を落とした・どの玉にも当てられなかった）は、打数がさらに減る。落ちた的玉はそのままで、点は入らない
    state.shotsLeft -= FOUL_PENALTY;
    state.chain = 0;
    if (scratch) placeCue(state.balls);
    events.push({ type: "miss", reason: scratch ? "scratch" : "noHit" });
  } else if (count === 0) {
    events.push({ type: "empty", chainLost: state.chain > 0 });
    state.chain = 0;
  } else {
    state.chain += 1;
    const multiplier = multiplierFor(state.chain);
    const points = BALL_POINTS * multiplier * count;
    state.score += points;
    events.push({ type: "score", points, multiplier, count });
  }

  const remaining = state.balls.filter((ball) => ball.id !== CUE && !ball.pocketed).length;
  if (remaining === 0) {
    const bonus = RACK_BONUS * state.rack;
    state.score += bonus;
    events.push({ type: "rack", bonus, rack: state.rack });
    state.rack += 1;
    state.table = createTable(pocketScale(state.rack));
    state.isBreak = true;
    const cue = cueBall(state);
    state.balls = [cue, ...rackBalls()];
    // 新しいラックと重なる手玉は、ヘッドスポットへ
    if (cue.pocketed || overlapsAny(state.balls, cue.x, cue.y, CUE) || cue.y < FOOT_SPOT.y + 4 * R) {
      placeCue(state.balls);
    }
  }

  state.shotPocketed = [];
  state.shotsLeft = Math.max(0, state.shotsLeft - 1);
  if (state.shotsLeft === 0) {
    state.phase = "over";
    events.push({ type: "over" });
  } else {
    state.phase = "aim";
  }
  return events;
}

// --- 狙いの予測 ---

export type Prediction = {
  // 手玉が進んで止まる（当たる）位置
  end: { x: number; y: number };
  // 的玉に当たるとき: その玉と、当たったあとの的玉・手玉の向き（長さ 1）
  target: { id: number; x: number; y: number } | null;
  objectDir: { x: number; y: number } | null;
  cueDir: { x: number; y: number } | null;
};

// 手玉から angle の向きにまっすぐ進んだとき、最初に当たるもの（的玉・クッション・ポケット）を求める
export function predict(state: BilliardsState, angle: number): Prediction {
  const cue = cueBall(state);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  // 的玉: 手玉の中心が的玉の中心から 2R の距離になる最初の位置
  let bestT = Infinity;
  let target: Ball | null = null;
  for (const ball of state.balls) {
    if (ball.id === CUE || ball.pocketed) continue;
    const fx = ball.x - cue.x;
    const fy = ball.y - cue.y;
    const along = fx * dx + fy * dy;
    if (along <= 0) continue;
    const perpSq = fx * fx + fy * fy - along * along;
    const reachSq = 4 * R * R;
    if (perpSq > reachSq) continue;
    const t = along - Math.sqrt(reachSq - perpSq);
    if (t >= 0 && t < bestT) {
      bestT = t;
      target = ball;
    }
  }
  // クッション・ポケット: 少しずつ進めて確かめる
  const limit = Math.min(bestT, Math.hypot(TABLE_WIDTH, TABLE_HEIGHT) + 4 * R);
  for (let t = 0; t < limit; t += 1.5) {
    const x = cue.x + dx * t;
    const y = cue.y + dy * t;
    const touchesCushion = state.table.cushions.some((segment) => {
      const point = closestPointOnSegment(segment, x, y);
      return Math.hypot(point.x - x, point.y - y) < R;
    });
    const inPocket = state.table.pockets.some((pocket) => Math.hypot(pocket.x - x, pocket.y - y) < pocket.capture);
    if (touchesCushion || inPocket) {
      return { end: { x, y }, target: null, objectDir: null, cueDir: null };
    }
  }
  if (!target) {
    return { end: { x: cue.x + dx * limit, y: cue.y + dy * limit }, target: null, objectDir: null, cueDir: null };
  }
  const ghost = { x: cue.x + dx * bestT, y: cue.y + dy * bestT };
  const ox = target.x - ghost.x;
  const oy = target.y - ghost.y;
  const length = Math.hypot(ox, oy) || 1;
  const objectDir = { x: ox / length, y: oy / length };
  // 手玉は、的玉の向きと直角に分かれる（まっすぐ当てたら止まる）
  const dot = dx * objectDir.x + dy * objectDir.y;
  const cx = dx - dot * objectDir.x;
  const cy = dy - dot * objectDir.y;
  const cueLength = Math.hypot(cx, cy);
  return {
    end: ghost,
    target: { id: target.id, x: target.x, y: target.y },
    objectDir,
    cueDir: cueLength > 0.05 ? { x: cx / cueLength, y: cy / cueLength } : null,
  };
}

export const remainingBalls = (state: BilliardsState) =>
  state.balls.filter((ball) => ball.id !== CUE && !ball.pocketed).length;
