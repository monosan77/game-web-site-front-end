// ブロック崩しの Canvas 描画（React 非依存）
import {
  COLORS,
  EXPLOSION_LIFETIME,
  EXPLOSION_RADIUS,
  FLASH_LIFETIME,
  ITEM_STYLES,
  LIFE_FLASH_DURATION,
  PADDLE_FLASH_DURATION,
  PARTICLE_LIFETIME,
  POPUP_LIFETIME,
  ROW_COLORS,
  SHAKE_DURATION,
  SHAKE_STRENGTH,
} from "@/app/play/[slug]/_games/breakout/constants";
import {
  BALL_RADIUS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  ITEM_HEIGHT,
  ITEM_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_Y,
  paddleWidth,
  type Block,
  type BreakoutState,
  type FallingItem,
} from "@/app/play/[slug]/_games/breakout/logic";

// ルールに関係しない見た目だけの状態（破片・得点表示・爆発・揺れ・ボールの残像）
export type Effects = {
  particles: { x: number; y: number; vx: number; vy: number; size: number; color: string; age: number }[];
  popups: { x: number; y: number; text: string; combo: boolean; age: number }[];
  explosions: { x: number; y: number; age: number }[];
  // 揺れの残り時間（秒）と強さ
  shake: number;
  shakeStrength: number;
  // 1つ目のボールの残像
  trail: { x: number; y: number }[];
  // 壊したブロックが白く光って消える
  flashes: { x: number; y: number; width: number; height: number; age: number }[];
  // パドルが光る・下の端が赤く光る残り時間（秒）
  paddleFlash: number;
  lifeFlash: number;
};

const FONT = "Inter, system-ui, sans-serif";

export function createEffects(): Effects {
  return {
    particles: [],
    popups: [],
    explosions: [],
    shake: 0,
    shakeStrength: 0,
    trail: [],
    flashes: [],
    paddleFlash: 0,
    lifeFlash: 0,
  };
}

// 色を白（amount > 0）か黒（amount < 0）に寄せる。ブロックの明暗をつけるのに使う
function shade(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const k = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * k);
  return `rgb(${mix((value >> 16) & 255)}, ${mix((value >> 8) & 255)}, ${mix(value & 255)})`;
}

// 揺らす。揺れている最中なら、強いほうの揺れを残す
export function shake(effects: Effects, strength: number = SHAKE_STRENGTH) {
  effects.shakeStrength = effects.shake > 0 ? Math.max(effects.shakeStrength, strength) : strength;
  effects.shake = SHAKE_DURATION;
}

export function blockColor(block: Block): string {
  switch (block.kind) {
    case "hard":
      return block.hp > 1 ? COLORS.hard : COLORS.hardCracked;
    case "bomb":
      return COLORS.bomb;
    case "wall":
      return COLORS.wall;
    default:
      return ROW_COLORS[block.row % ROW_COLORS.length];
  }
}

function drawBomb(ctx: CanvasRenderingContext2D, block: Block, time: number) {
  const cx = block.x + block.width / 2;
  const cy = block.y + block.height / 2 + 1;
  const r = block.height * 0.32;
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.bombFuse;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.6, cy - r * 0.6);
  ctx.quadraticCurveTo(cx + r * 1.2, cy - r * 1.4, cx + r * 1.6, cy - r * 1.1);
  ctx.stroke();
  // 導火線の火花（ちらつかせる）
  ctx.fillStyle = COLORS.bombSpark;
  ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(time / 90));
  ctx.beginPath();
  ctx.arc(cx + r * 1.6, cy - r * 1.1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawWall(ctx: CanvasRenderingContext2D, block: Block) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(block.x, block.y, block.width, block.height, 4);
  ctx.clip();
  ctx.strokeStyle = COLORS.wallStripe;
  ctx.lineWidth = 4;
  for (let x = block.x - block.height; x < block.x + block.width; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, block.y + block.height);
    ctx.lineTo(x + block.height, block.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, COLORS.backgroundTop);
  gradient.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // 薄い方眼
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 24; x < FIELD_WIDTH; x += 24) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, FIELD_HEIGHT);
  }
  for (let y = 24; y < FIELD_HEIGHT; y += 24) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(FIELD_WIDTH, y + 0.5);
  }
  ctx.stroke();
}

// ボールを落とした直後、下の端を赤く光らせる
function drawLifeFlash(ctx: CanvasRenderingContext2D, effects: Effects) {
  if (effects.lifeFlash <= 0) {
    return;
  }
  const height = 120;
  const gradient = ctx.createLinearGradient(0, FIELD_HEIGHT - height, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, "rgba(244, 63, 94, 0)");
  gradient.addColorStop(1, COLORS.lifeFlash);
  ctx.globalAlpha = effects.lifeFlash / LIFE_FLASH_DURATION;
  ctx.fillStyle = gradient;
  ctx.fillRect(0, FIELD_HEIGHT - height, FIELD_WIDTH, height);
  ctx.globalAlpha = 1;
}

function drawBlocks(ctx: CanvasRenderingContext2D, blocks: Block[], time: number) {
  for (const block of blocks) {
    const radius = 4;
    const color = blockColor(block);
    if (block.kind === "wall") {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(block.x, block.y, block.width, block.height, radius);
      ctx.fill();
      drawWall(ctx, block);
      continue;
    }
    // 上が明るく下が暗いグラデーションで、ふくらんだ宝石のように見せる。通常のブロックは少し光らせる
    const gradient = ctx.createLinearGradient(0, block.y, 0, block.y + block.height);
    gradient.addColorStop(0, shade(color, 0.3));
    gradient.addColorStop(0.55, color);
    gradient.addColorStop(1, shade(color, -0.3));
    ctx.save();
    if (block.kind === "normal") {
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(block.x, block.y, block.width, block.height, radius);
    ctx.fill();
    ctx.restore();
    // 上のツヤと、下の縁の影
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.roundRect(block.x + 3, block.y + 2, block.width - 6, block.height * 0.28, 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(block.x + 2, block.y + block.height - 2, block.width - 4, 1.5);

    if (block.kind === "bomb") {
      drawBomb(ctx, block, time);
    } else if (block.item) {
      // アイテム入り: 白い丸に記号
      const cx = block.x + block.width / 2;
      const cy = block.y + block.height / 2;
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(cx, cy, block.height * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ITEM_STYLES[block.item].color;
      ctx.font = `800 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ITEM_STYLES[block.item].symbol, cx, cy + 0.5);
    } else if (block.kind === "hard" && block.hp === 1) {
      // ひびの入った硬いブロック
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(block.x + block.width * 0.3, block.y);
      ctx.lineTo(block.x + block.width * 0.45, block.y + block.height * 0.5);
      ctx.lineTo(block.x + block.width * 0.38, block.y + block.height);
      ctx.moveTo(block.x + block.width * 0.45, block.y + block.height * 0.5);
      ctx.lineTo(block.x + block.width * 0.7, block.y + block.height * 0.65);
      ctx.stroke();
    }
  }
}

function drawItems(ctx: CanvasRenderingContext2D, items: FallingItem[]) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 11px ${FONT}`;
  for (const item of items) {
    const style = ITEM_STYLES[item.kind];
    const top = item.y - ITEM_HEIGHT / 2;
    const gradient = ctx.createLinearGradient(0, top, 0, top + ITEM_HEIGHT);
    gradient.addColorStop(0, shade(style.color, 0.35));
    gradient.addColorStop(1, shade(style.color, -0.2));
    ctx.save();
    ctx.shadowColor = style.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(item.x - ITEM_WIDTH / 2, top, ITEM_WIDTH, ITEM_HEIGHT, ITEM_HEIGHT / 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.roundRect(item.x - ITEM_WIDTH / 2 + 4, top + 2, ITEM_WIDTH - 8, ITEM_HEIGHT * 0.3, 2);
    ctx.fill();
    ctx.fillStyle = COLORS.itemIcon;
    ctx.fillText(style.symbol, item.x, item.y + 0.5);
  }
}

function drawPaddle(ctx: CanvasRenderingContext2D, state: BreakoutState, effects: Effects) {
  const width = paddleWidth(state);
  const x = state.paddleX - width / 2;
  const flash = effects.paddleFlash / PADDLE_FLASH_DURATION;
  const gradient = ctx.createLinearGradient(0, PADDLE_Y, 0, PADDLE_Y + PADDLE_HEIGHT);
  gradient.addColorStop(0, COLORS.paddleLight);
  gradient.addColorStop(0.5, COLORS.paddle);
  gradient.addColorStop(1, COLORS.paddleDark);
  ctx.save();
  ctx.shadowColor = COLORS.paddleGlow;
  ctx.shadowBlur = 10 + flash * 16;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, PADDLE_Y, width, PADDLE_HEIGHT, PADDLE_HEIGHT / 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.roundRect(x + 6, PADDLE_Y + 2, width - 12, 3, 1.5);
  ctx.fill();
  // 打ち返した瞬間、白く光らせる
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.7;
    ctx.fillStyle = COLORS.flash;
    ctx.beginPath();
    ctx.roundRect(x, PADDLE_Y, width, PADDLE_HEIGHT, PADDLE_HEIGHT / 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawBalls(ctx: CanvasRenderingContext2D, state: BreakoutState, effects: Effects) {
  const piercing = state.pierceTime > 0;
  effects.trail.forEach((p, i) => {
    ctx.fillStyle = piercing ? COLORS.ballPierceGlow : COLORS.ballTrail;
    ctx.beginPath();
    ctx.arc(p.x, p.y, BALL_RADIUS * ((i + 1) / effects.trail.length), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.save();
  ctx.shadowColor = piercing ? COLORS.ballPierceGlow : COLORS.ballGlow;
  ctx.shadowBlur = piercing ? 16 : 12;
  ctx.fillStyle = piercing ? COLORS.ballPierce : COLORS.ball;
  for (const ball of state.balls) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: Effects) {
  // 壊れたブロックが少し膨らみながら白く光って消える
  for (const flash of effects.flashes) {
    const t = flash.age / FLASH_LIFETIME;
    const grow = 1 + t * 0.25;
    const w = flash.width * grow;
    const h = flash.height * grow;
    ctx.globalAlpha = Math.max(0, 1 - t) * 0.9;
    ctx.fillStyle = COLORS.flash;
    ctx.beginPath();
    ctx.roundRect(flash.x + flash.width / 2 - w / 2, flash.y + flash.height / 2 - h / 2, w, h, 4);
    ctx.fill();
  }
  for (const explosion of effects.explosions) {
    const t = explosion.age / EXPLOSION_LIFETIME;
    const radius = EXPLOSION_RADIUS * (0.3 + 0.7 * t);
    ctx.globalAlpha = Math.max(0, 1 - t);
    const gradient = ctx.createRadialGradient(explosion.x, explosion.y, 0, explosion.x, explosion.y, radius);
    gradient.addColorStop(0, COLORS.explosionCore);
    gradient.addColorStop(0.5, COLORS.explosion);
    gradient.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.explosionCore;
    ctx.lineWidth = 3 * (1 - t);
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, radius * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 破片は「加算」で重ねて、暗い盤面で光って見えるようにする
  ctx.globalCompositeOperation = "lighter";
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / PARTICLE_LIFETIME);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const popup of effects.popups) {
    const t = popup.age / POPUP_LIFETIME;
    // 出た瞬間に少し大きく弾ませる
    const pop = t < 0.15 ? 1 + (0.15 - t) * 2.5 : 1;
    ctx.globalAlpha = Math.max(0, t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
    ctx.font = `900 ${Math.round((popup.combo ? 18 : 14) * pop)}px ${FONT}`;
    const y = popup.y - t * 28;
    ctx.strokeStyle = COLORS.popupStroke;
    ctx.lineWidth = 4;
    ctx.strokeText(popup.text, popup.x, y);
    ctx.fillStyle = popup.combo ? COLORS.popupCombo : COLORS.popup;
    ctx.fillText(popup.text, popup.x, y);
  }
  ctx.globalAlpha = 1;
}

// 演出を時間 dt（秒）だけ進める
export function updateEffects(effects: Effects, dt: number) {
  for (const p of effects.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt; // 重力
  }
  effects.particles = effects.particles.filter((p) => p.age < PARTICLE_LIFETIME);
  for (const popup of effects.popups) {
    popup.age += dt;
  }
  effects.popups = effects.popups.filter((popup) => popup.age < POPUP_LIFETIME);
  for (const explosion of effects.explosions) {
    explosion.age += dt;
  }
  effects.explosions = effects.explosions.filter((explosion) => explosion.age < EXPLOSION_LIFETIME);
  for (const flash of effects.flashes) {
    flash.age += dt;
  }
  effects.flashes = effects.flashes.filter((flash) => flash.age < FLASH_LIFETIME);
  effects.shake = Math.max(0, effects.shake - dt);
  effects.paddleFlash = Math.max(0, effects.paddleFlash - dt);
  effects.lifeFlash = Math.max(0, effects.lifeFlash - dt);
}

// width は Canvas の表示幅（CSS px）。ctx には devicePixelRatio の拡大をかけておく。time は火花のちらつき用（ms）
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: BreakoutState,
  effects: Effects,
  time: number,
) {
  const scale = width / FIELD_WIDTH;
  ctx.save();
  ctx.scale(scale, scale);

  drawBackground(ctx);
  drawLifeFlash(ctx, effects);

  // 揺れ（だんだん弱くする）
  if (effects.shake > 0) {
    const strength = effects.shakeStrength * (effects.shake / SHAKE_DURATION);
    ctx.translate((Math.random() * 2 - 1) * strength, (Math.random() * 2 - 1) * strength);
  }

  drawBlocks(ctx, state.blocks, time);
  drawItems(ctx, state.items);
  drawPaddle(ctx, state, effects);
  if (!state.over) {
    drawBalls(ctx, state, effects);
  }
  drawEffects(ctx, effects);
  ctx.restore();
}
