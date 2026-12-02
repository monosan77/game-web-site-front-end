// ブロック崩しの Canvas 描画（React 非依存）
import {
  COLORS,
  EXPLOSION_LIFETIME,
  EXPLOSION_RADIUS,
  ITEM_STYLES,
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
};

const FONT = "Inter, system-ui, sans-serif";

export function createEffects(): Effects {
  return { particles: [], popups: [], explosions: [], shake: 0, shakeStrength: 0, trail: [] };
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

function drawBlocks(ctx: CanvasRenderingContext2D, blocks: Block[], time: number) {
  for (const block of blocks) {
    const radius = 4;
    ctx.fillStyle = blockColor(block);
    ctx.beginPath();
    ctx.roundRect(block.x, block.y, block.width, block.height, radius);
    ctx.fill();

    if (block.kind === "wall") {
      drawWall(ctx, block);
      continue;
    }
    // 上面を明るくして少し立体的に見せる
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.beginPath();
    ctx.roundRect(block.x, block.y, block.width, block.height * 0.45, [radius, radius, 0, 0]);
    ctx.fill();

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
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.roundRect(item.x - ITEM_WIDTH / 2, item.y - ITEM_HEIGHT / 2, ITEM_WIDTH, ITEM_HEIGHT, ITEM_HEIGHT / 2);
    ctx.fill();
    ctx.fillStyle = COLORS.itemIcon;
    ctx.fillText(style.symbol, item.x, item.y + 0.5);
  }
}

function drawPaddle(ctx: CanvasRenderingContext2D, state: BreakoutState) {
  const width = paddleWidth(state);
  const x = state.paddleX - width / 2;
  ctx.fillStyle = COLORS.paddle;
  ctx.beginPath();
  ctx.roundRect(x, PADDLE_Y, width, PADDLE_HEIGHT, PADDLE_HEIGHT / 2);
  ctx.fill();
  ctx.fillStyle = COLORS.paddleHighlight;
  ctx.beginPath();
  ctx.roundRect(x + 6, PADDLE_Y + 2, width - 12, 3, 1.5);
  ctx.fill();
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
  if (piercing) {
    ctx.shadowColor = COLORS.ballPierceGlow;
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = piercing ? COLORS.ballPierce : COLORS.ball;
  for (const ball of state.balls) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: Effects) {
  for (const explosion of effects.explosions) {
    const t = explosion.age / EXPLOSION_LIFETIME;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.fillStyle = COLORS.explosion;
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, EXPLOSION_RADIUS * (0.3 + 0.7 * t), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / PARTICLE_LIFETIME);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const popup of effects.popups) {
    const t = popup.age / POPUP_LIFETIME;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.font = `800 ${popup.combo ? 18 : 14}px ${FONT}`;
    ctx.fillStyle = popup.combo ? COLORS.popupCombo : COLORS.popup;
    ctx.fillText(popup.text, popup.x, popup.y - t * 28);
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
  effects.shake = Math.max(0, effects.shake - dt);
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

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // 揺れ（だんだん弱くする）
  if (effects.shake > 0) {
    const strength = effects.shakeStrength * (effects.shake / SHAKE_DURATION);
    ctx.translate((Math.random() * 2 - 1) * strength, (Math.random() * 2 - 1) * strength);
  }

  drawBlocks(ctx, state.blocks, time);
  drawItems(ctx, state.items);
  drawPaddle(ctx, state);
  if (!state.over) {
    drawBalls(ctx, state, effects);
  }
  drawEffects(ctx, effects);
  ctx.restore();
}
