// Canvas のゲームで使う、ルールに関係しない見た目だけの演出（破片・得点の浮き上がり・広がる輪・画面の揺れ）。
// ゲームループで updateCanvasEffects で時間を進め、描画の最後に drawCanvasEffects で描く。座標はゲームの論理座標

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  life: number;
  // 下向きの加速度（px/s²）
  gravity: number;
};

export type Popup = { x: number; y: number; text: string; color: string; size: number; age: number; life: number };

export type Ring = { x: number; y: number; radius: number; color: string; width: number; age: number; life: number };

export type CanvasEffects = {
  particles: Particle[];
  popups: Popup[];
  rings: Ring[];
  // 揺れの残り時間・長さ（秒）と強さ（px）
  shakeTime: number;
  shakeDuration: number;
  shakeStrength: number;
};

const FONT = "Inter, system-ui, sans-serif";
// 得点の表示が、消えるまでに浮き上がる距離（px）
const POPUP_RISE = 28;

export function createCanvasEffects(): CanvasEffects {
  return { particles: [], popups: [], rings: [], shakeTime: 0, shakeDuration: 0, shakeStrength: 0 };
}

type BurstOptions = {
  color: string;
  count?: number;
  // 飛び散る速さの最大（px/s）。実際の速さは、この 0.3〜1 倍のランダム
  speed?: number;
  size?: number;
  life?: number;
  gravity?: number;
};

// (x, y) から破片を四方に飛び散らせる
export function burst(
  effects: CanvasEffects,
  x: number,
  y: number,
  { color, count = 12, speed = 180, size = 4, life = 0.6, gravity = 0 }: BurstOptions,
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.3 + Math.random() * 0.7);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      size: size * (0.6 + Math.random() * 0.8),
      color,
      age: 0,
      life: life * (0.7 + Math.random() * 0.6),
      gravity,
    });
  }
}

// 得点などの文字を、浮き上がりながら消えるように出す
export function addPopup(
  effects: CanvasEffects,
  x: number,
  y: number,
  text: string,
  { color = "#ffffff", size = 14, life = 0.8 }: { color?: string; size?: number; life?: number } = {},
) {
  effects.popups.push({ x, y, text, color, size, age: 0, life });
}

// 広がりながら消える輪（爆発の衝撃・アイテムを取ったときなど）
export function addRing(
  effects: CanvasEffects,
  x: number,
  y: number,
  { color, radius, width = 3, life = 0.4 }: { color: string; radius: number; width?: number; life?: number },
) {
  effects.rings.push({ x, y, radius, color, width, age: 0, life });
}

// 揺らす。揺れている最中なら、強いほうの揺れを残す
export function shake(effects: CanvasEffects, strength: number, duration = 0.25) {
  effects.shakeStrength = effects.shakeTime > 0 ? Math.max(effects.shakeStrength, strength) : strength;
  effects.shakeDuration = Math.max(duration, effects.shakeTime);
  effects.shakeTime = effects.shakeDuration;
}

// 演出を時間 dt（秒）だけ進める
export function updateCanvasEffects(effects: CanvasEffects, dt: number) {
  for (const p of effects.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }
  effects.particles = effects.particles.filter((p) => p.age < p.life);
  for (const popup of effects.popups) popup.age += dt;
  effects.popups = effects.popups.filter((popup) => popup.age < popup.life);
  for (const ring of effects.rings) ring.age += dt;
  effects.rings = effects.rings.filter((ring) => ring.age < ring.life);
  effects.shakeTime = Math.max(0, effects.shakeTime - dt);
}

// 揺れの分だけ描画をずらす（だんだん弱くする）。ctx.save() のあと、盤面を描く前に呼ぶ
export function applyShake(ctx: CanvasRenderingContext2D, effects: CanvasEffects) {
  if (effects.shakeTime <= 0) {
    return;
  }
  const strength = effects.shakeStrength * (effects.shakeTime / effects.shakeDuration);
  ctx.translate((Math.random() * 2 - 1) * strength, (Math.random() * 2 - 1) * strength);
}

// 演出を描く。盤面のあと（いちばん上）に描く
export function drawCanvasEffects(ctx: CanvasRenderingContext2D, effects: CanvasEffects) {
  for (const ring of effects.rings) {
    const t = ring.age / ring.life;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width * (1 - t * 0.6);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius * (0.25 + 0.75 * t), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const popup of effects.popups) {
    const t = popup.age / popup.life;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    ctx.font = `800 ${popup.size}px ${FONT}`;
    // 背景の色に関係なく読めるよう、暗い縁取りを付ける
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
    ctx.strokeText(popup.text, popup.x, popup.y - t * POPUP_RISE);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y - t * POPUP_RISE);
  }
  ctx.globalAlpha = 1;
}
