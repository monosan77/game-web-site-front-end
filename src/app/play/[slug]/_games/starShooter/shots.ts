// 敵の弾と、その撃ち方（雑魚とボスで共通）

// 敵の弾。r は当たり判定と見た目の半径
export type EnemyBullet = { x: number; y: number; vx: number; vy: number; r: number };

type Point = { x: number; y: number };

// to をねらって撃つ（offset でねらいから角度をずらす）
export function aimed(from: Point, to: Point, speed: number, r: number, offset = 0): EnemyBullet {
  return angled(from, Math.atan2(to.y - from.y, to.x - from.x) + offset, speed, r);
}

// 決まった向き（ラジアン。0 が右、π/2 が下）に撃つ
export function angled(from: Point, angle: number, speed: number, r: number): EnemyBullet {
  return { x: from.x, y: from.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r };
}

// 全方向に輪の形で撃つ
export function ring(from: Point, count: number, offset: number, speed: number, r: number): EnemyBullet[] {
  return Array.from({ length: count }, (_, i) => angled(from, offset + (i / count) * Math.PI * 2, speed, r));
}

// to をねらった扇形（count 発を spread ずつ広げる）
export function fan(from: Point, to: Point, count: number, spread: number, speed: number, r: number): EnemyBullet[] {
  return Array.from({ length: count }, (_, i) => aimed(from, to, speed, r, (i - (count - 1) / 2) * spread));
}
