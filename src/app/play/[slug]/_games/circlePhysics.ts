// 円だけの小さな物理演算（React 非依存）。重力・円どうしの当たり・壁と床・転がり（見た目の回転）を扱う。
// 箱の中で玉が積み重なり、押し合うゲームの土台。座標はゲームの論理座標（px）、y は下向き。
//
// どの端末でも同じ動きになるよう、時間はいつも同じ幅（stepCircles の dt。ふつうは CIRCLE_STEP）で進める。
// 画面の更新の間隔（60Hz・120Hz など）とは、呼ぶ側で切り離す（accumulateSteps）。

export type Circle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  // 見た目の回転（ラジアン）と、その速さ
  angle: number;
  spin: number;
};

export type CircleWorld = {
  // 壁の内側の幅と、床の高さ（上は開いている）
  width: number;
  height: number;
  gravity: number;
  // 跳ね返りの強さ（0 で跳ねない）
  restitution: number;
  // ふれている面に沿った動きを弱める強さ（0〜1）
  friction: number;
  // 位置の重なりを直す回数（多いほど積み重なっても沈みにくい）
  iterations: number;
};

// ふれている2つの円（bodies の番号）
export type CircleContact = { a: number; b: number };

// 1回に進める時間（秒）
export const CIRCLE_STEP = 1 / 120;
// 重なりを直すときに残す、わずかな重なり（px）。小刻みな震えを防ぐ
const SLOP = 0.3;
// ふれているとみなす距離の余裕（px）
const TOUCH_MARGIN = 0.8;
// 速さの減衰（1回あたり。空気抵抗の代わり）
const DAMPING = 0.9995;

// 重さは面積に比例させる（大きい玉は小さい玉に押されにくい）
const inverseMass = (circle: Circle) => 1 / (circle.r * circle.r);

function resolveWalls(circle: Circle, world: CircleWorld, touching: boolean[], index: number) {
  if (circle.x - circle.r < 0) {
    circle.x = circle.r;
    if (circle.vx < 0) circle.vx = -circle.vx * world.restitution;
    circle.vy *= 1 - world.friction * 0.2;
  } else if (circle.x + circle.r > world.width) {
    circle.x = world.width - circle.r;
    if (circle.vx > 0) circle.vx = -circle.vx * world.restitution;
    circle.vy *= 1 - world.friction * 0.2;
  }
  if (circle.y + circle.r > world.height) {
    circle.y = world.height - circle.r;
    if (circle.vy > 0) circle.vy = -circle.vy * world.restitution;
    circle.vx *= 1 - world.friction * 0.1;
    touching[index] = true;
  }
}

// 時間 dt（秒）だけ進め、ふれている円の組を返す
export function stepCircles(bodies: Circle[], world: CircleWorld, dt: number = CIRCLE_STEP): CircleContact[] {
  const touching = bodies.map(() => false);
  for (const body of bodies) {
    body.vy += world.gravity * dt;
    body.vx *= DAMPING;
    body.vy *= DAMPING;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
  }

  // 位置の重なりを直す（重さに応じて押し合う）
  for (let iteration = 0; iteration < world.iterations; iteration++) {
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = a.r + b.r;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq >= reach * reach) continue;
        const distance = Math.sqrt(distanceSq) || 0.0001;
        const overlap = reach - distance - SLOP;
        if (overlap <= 0) continue;
        const nx = distance > 0.0001 ? dx / distance : 0;
        const ny = distance > 0.0001 ? dy / distance : 1;
        const ia = inverseMass(a);
        const ib = inverseMass(b);
        const total = ia + ib;
        a.x -= nx * overlap * (ia / total);
        a.y -= ny * overlap * (ia / total);
        b.x += nx * overlap * (ib / total);
        b.y += ny * overlap * (ib / total);
      }
    }
    for (let i = 0; i < bodies.length; i++) resolveWalls(bodies[i], world, touching, i);
  }

  // 速さを直す（ぶつかって近づく向きの速さを打ち消し、面に沿った動きを弱める）
  const contacts: CircleContact[] = [];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const reach = a.r + b.r + TOUCH_MARGIN;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq > reach * reach) continue;
      contacts.push({ a: i, b: j });
      touching[i] = true;
      touching[j] = true;
      const distance = Math.sqrt(distanceSq) || 0.0001;
      const nx = dx / distance;
      const ny = dy / distance;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn >= 0) continue;
      const ia = inverseMass(a);
      const ib = inverseMass(b);
      const impulse = (-(1 + world.restitution) * vn) / (ia + ib);
      a.vx -= impulse * nx * ia;
      a.vy -= impulse * ny * ia;
      b.vx += impulse * nx * ib;
      b.vy += impulse * ny * ib;
      // 面に沿った速さ（摩擦）。押し合う強さに比例した分だけ弱める
      const tx = -ny;
      const ty = nx;
      const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
      const frictionImpulse = Math.max(-impulse * world.friction, Math.min(impulse * world.friction, -vt / (ia + ib)));
      a.vx -= frictionImpulse * tx * ia;
      a.vy -= frictionImpulse * ty * ia;
      b.vx += frictionImpulse * tx * ib;
      b.vy += frictionImpulse * ty * ib;
    }
  }

  // 見た目の回転。何かにふれていれば、横に動いた分だけ転がる
  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    if (touching[i]) body.spin += (body.vx / body.r - body.spin) * 0.3;
    else body.spin *= 0.995;
    body.angle += body.spin * dt;
  }
  return contacts;
}

// 画面の更新で経った時間 elapsed（秒）を足し、決まった幅で何回進めるかを返す。
// 余りは次に持ち越す。重い端末で止まらないよう、1回の更新で進める回数に上限を設ける
export function accumulateSteps(
  accumulator: { time: number },
  elapsed: number,
  step: number = CIRCLE_STEP,
  maxSteps = 8,
): number {
  accumulator.time = Math.min(accumulator.time + elapsed, step * maxSteps);
  const steps = Math.floor(accumulator.time / step);
  accumulator.time -= steps * step;
  return steps;
}
