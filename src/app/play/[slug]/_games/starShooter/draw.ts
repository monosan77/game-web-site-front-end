// スターシューターの Canvas 描画（React 非依存）
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  BEAM_WIDTH,
  BULLET_RADIUS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  LARGE_BULLET_RADIUS,
} from "@/app/play/[slug]/_games/starShooter/constants";
import { BOSS_COLORS, shielded } from "@/app/play/[slug]/_games/starShooter/bosses";
import { ENEMY_TYPES } from "@/app/play/[slug]/_games/starShooter/enemies";
import { ITEM_TYPES } from "@/app/play/[slug]/_games/starShooter/items";
import { bossEntering, bossHealth, type Enemy, type ShooterState } from "@/app/play/[slug]/_games/starShooter/logic";
import { WEAPONS } from "@/app/play/[slug]/_games/starShooter/weapons";

const FONT = "Inter, system-ui, sans-serif";

// 背景の星。奥（層 0）ほど小さく・暗く・遅く流す
const STAR_LAYERS = [
  { speed: 18, size: 1, alpha: 0.35 },
  { speed: 42, size: 1.5, alpha: 0.6 },
  { speed: 90, size: 2.2, alpha: 0.9 },
];

// 毎回同じ並びになる疑似乱数（0〜1）
function hash(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

const STARS = Array.from({ length: 72 }, (_, i) => ({
  x: hash(i) * FIELD_WIDTH,
  y: hash(i + 500) * FIELD_HEIGHT,
  layer: i % STAR_LAYERS.length,
}));

function drawBackground(ctx: CanvasRenderingContext2D, seconds: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, COLORS.backgroundTop);
  gradient.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.fillStyle = COLORS.star;
  for (const star of STARS) {
    const layer = STAR_LAYERS[star.layer];
    ctx.globalAlpha = layer.alpha;
    const y = (star.y + seconds * layer.speed) % FIELD_HEIGHT;
    ctx.fillRect(star.x, y, layer.size, layer.size);
  }
  ctx.globalAlpha = 1;
}

function polygon(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: ShooterState, time: number) {
  const { x, y } = state.player;
  // 無敵中は点滅させる
  if (state.invincible > 0 && Math.floor(time / 80) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.save();
  ctx.translate(x, y);
  // エンジンの炎（ちらつかせる）
  ctx.fillStyle = COLORS.playerFlame;
  const flame = 7 + Math.abs(Math.sin(time / 40)) * 6;
  polygon(ctx, [
    [-4, 9],
    [4, 9],
    [0, 9 + flame],
  ]);
  ctx.fillStyle = COLORS.player;
  polygon(ctx, [
    [0, -16],
    [5, -4],
    [14, 8],
    [5, 6],
    [0, 11],
    [-5, 6],
    [-14, 8],
    [-5, -4],
  ]);
  ctx.fillStyle = COLORS.playerCockpit;
  ctx.beginPath();
  ctx.ellipse(0, -3, 2.6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  // バリア（1回だけ攻撃を防ぐ）
  if (state.barrier) {
    ctx.strokeStyle = ITEM_TYPES.barrier.color;
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(time / 150);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 当たり判定（ここに弾が当たるとやられる）
  ctx.fillStyle = COLORS.hitbox;
  ctx.strokeStyle = COLORS.player;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y + 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// ボスと部品。種類ごとに形と色を変える
function drawBoss(ctx: CanvasRenderingContext2D, enemy: Enemy, state: ShooterState, time: number) {
  const info = enemy.boss!;
  const r = enemy.radius;
  const colors = BOSS_COLORS[info.type];
  const flash = enemy.flash > 0;
  const body = flash ? COLORS.hitFlash : colors.body;
  const core = flash ? COLORS.hitFlash : colors.core;
  // 段階が進むほど、核が速く脈打つ
  const pulse = 0.3 + 0.06 * Math.sin(time / (150 - info.phase * 40));
  if (bossEntering(enemy)) ctx.globalAlpha = 0.7;
  const circle = (x: number, y: number, radius: number) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  if (enemy.kind === "cannon") {
    // 要塞の砲台: 四角い台に、自機へ向く砲身
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-r, -r, r * 2, r * 2, 4);
    ctx.fill();
    ctx.save();
    ctx.rotate(Math.atan2(state.player.y - enemy.y, state.player.x - enemy.x) - Math.PI / 2);
    ctx.fillStyle = core;
    ctx.fillRect(-3, 0, 6, r * 1.3);
    ctx.restore();
    circle(0, 0, r * 0.4);
    return;
  }

  switch (info.type) {
    case "spinner":
      // 回る4本の腕と、丸い本体
      ctx.save();
      ctx.rotate(enemy.angle);
      ctx.fillStyle = body;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, r * 0.4, 10, r * 0.8);
      }
      ctx.restore();
      ctx.fillStyle = body;
      circle(0, 0, r * 0.75);
      ctx.fillStyle = core;
      circle(0, 0, r * pulse);
      break;
    case "twins":
      // 左右で向きを変えた、尖った機体
      ctx.scale(info.side, 1);
      ctx.fillStyle = body;
      polygon(ctx, [
        [0, r * 1.1],
        [r * 1.2, -r * 0.3],
        [r * 0.3, -r * 0.9],
        [-r * 0.8, -r * 0.5],
      ]);
      ctx.fillStyle = core;
      circle(r * 0.15, 0, r * pulse * 1.3);
      break;
    case "mother": {
      // 横に長い船体と、雑魚の出てくる格納庫
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      for (const dx of [-r, 0, r]) ctx.fillRect(dx - 8, r * 0.25, 16, 10);
      ctx.fillStyle = core;
      circle(0, -r * 0.15, r * pulse * 0.9);
      break;
    }
    case "rammer":
      // 前に角を出した機体。ねらっている間は角が光る
      ctx.fillStyle = body;
      polygon(ctx, [
        [0, r * 1.4],
        [r, -r * 0.2],
        [r * 0.6, -r * 0.9],
        [-r * 0.6, -r * 0.9],
        [-r, -r * 0.2],
      ]);
      ctx.fillStyle = info.mode === 1 && Math.floor(time / 60) % 2 === 0 ? COLORS.hitFlash : core;
      polygon(ctx, [
        [0, r * 1.4],
        [r * 0.35, r * 0.4],
        [-r * 0.35, r * 0.4],
      ]);
      circle(0, -r * 0.2, r * pulse);
      break;
    case "fortress":
      // 六角形の本体。砲台が残っている間はバリアの輪
      ctx.fillStyle = body;
      polygon(
        ctx,
        Array.from({ length: 6 }, (_, i): [number, number] => [
          Math.cos((i * Math.PI) / 3 + Math.PI / 6) * r,
          Math.sin((i * Math.PI) / 3 + Math.PI / 6) * r,
        ]),
      );
      ctx.fillStyle = core;
      circle(0, 0, r * pulse * 1.2);
      if (shielded(enemy, state.enemies)) {
        ctx.strokeStyle = ITEM_TYPES.barrier.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time / 120);
        ctx.beginPath();
        ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, state: ShooterState, time: number) {
  if (enemy.kind === "boss" || enemy.kind === "cannon") {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    drawBoss(ctx, enemy, state, time);
    ctx.restore();
    ctx.globalAlpha = 1;
    return;
  }
  const r = enemy.radius;
  const color = enemy.flash > 0 ? COLORS.hitFlash : ENEMY_TYPES[enemy.kind].color;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // アイテムを落とす敵は、金色の輪で光らせる
  if (enemy.carrier) {
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time / 120);
    ctx.strokeStyle = COLORS.carrierGlow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = color;
  switch (enemy.kind) {
    case "drone":
      polygon(ctx, [
        [0, r],
        [r, 0],
        [0, -r],
        [-r, 0],
      ]);
      break;
    case "weaver":
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
      polygon(ctx, [
        [r * 0.5, -r * 0.3],
        [r * 1.15, -r * 0.8],
        [r * 0.9, r * 0.3],
      ]);
      polygon(ctx, [
        [-r * 0.5, -r * 0.3],
        [-r * 1.15, -r * 0.8],
        [-r * 0.9, r * 0.3],
      ]);
      break;
    case "swooper":
      // 進む向きに尖った細い機体
      ctx.rotate(enemy.angle);
      polygon(ctx, [
        [r * 1.2, 0],
        [-r * 0.8, r * 0.8],
        [-r * 0.4, 0],
        [-r * 0.8, -r * 0.8],
      ]);
      break;
    case "gunner":
      polygon(
        ctx,
        Array.from({ length: 6 }, (_, i): [number, number] => [
          Math.cos((i * Math.PI) / 3) * r,
          Math.sin((i * Math.PI) / 3) * r,
        ]),
      );
      ctx.fillRect(-2.5, r * 0.4, 5, r * 0.8);
      break;
    case "sprayer":
      // 回る8つの突起（弾をばらまく向きに合わせて回す）
      ctx.rotate(enemy.angle);
      polygon(
        ctx,
        Array.from({ length: 16 }, (_, i): [number, number] => {
          const radius = i % 2 === 0 ? r : r * 0.6;
          return [Math.cos((i * Math.PI) / 8) * radius, Math.sin((i * Math.PI) / 8) * radius];
        }),
      );
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "tank":
      ctx.beginPath();
      ctx.roundRect(-r, -r * 0.8, r * 2, r * 1.6, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.fillRect(-r * 0.45, -r * 0.4, r * 0.9, r * 0.8);
      break;
    case "dasher": {
      // 進む向きに尖らせる（止まっている間は下向き）
      const angle = enemy.vx === 0 && enemy.vy === 0 ? Math.PI / 2 : Math.atan2(enemy.vy, enemy.vx);
      ctx.rotate(angle - Math.PI / 2);
      polygon(ctx, [
        [0, r * 1.2],
        [r, -r * 0.6],
        [0, -r * 0.2],
        [-r, -r * 0.6],
      ]);
      break;
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawBullets(ctx: CanvasRenderingContext2D, state: ShooterState) {
  ctx.fillStyle = WEAPONS[state.weapon].color;
  for (const bullet of state.bullets) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx) + Math.PI / 2);
    ctx.beginPath();
    ctx.roundRect(-BULLET_RADIUS / 2 - 0.5, -6, BULLET_RADIUS + 1, 12, 2);
    ctx.fill();
    ctx.restore();
  }
}

// レーザー（ビーム）: 自機の前から画面の上まで、ちらつく光の柱
function drawBeam(ctx: CanvasRenderingContext2D, state: ShooterState, time: number) {
  if (!WEAPONS[state.weapon].beam || state.phase === "ready" || state.phase === "over") return;
  const { x, y } = state.player;
  const top = y - 16;
  const width = BEAM_WIDTH * (0.85 + 0.15 * Math.sin(time / 30));
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = WEAPONS.laser.color;
  ctx.fillRect(x - width / 2 - 4, 0, width + 8, top);
  ctx.globalAlpha = 0.9;
  ctx.fillRect(x - width / 2, 0, width, top);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - width / 6, 0, width / 3, top);
  ctx.beginPath();
  ctx.arc(x, top, width * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawEnemyBullets(ctx: CanvasRenderingContext2D, state: ShooterState) {
  for (const bullet of state.enemyBullets) {
    // 大きい弾（遅い）はオレンジ、小さい弾（速い）はピンク
    ctx.fillStyle = bullet.r >= LARGE_BULLET_RADIUS ? COLORS.enemyBulletLarge : COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.enemyBulletCore;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

// アイテム。種類ごとの色と文字で描き、レアアイテムは光の輪で目立たせる
function drawItems(ctx: CanvasRenderingContext2D, state: ShooterState, time: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const item of state.items) {
    const type = ITEM_TYPES[item.kind];
    const r = 11 + Math.sin(time / 100) * 1.2;
    if (type.rare) {
      ctx.strokeStyle = type.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(time / 120));
      ctx.beginPath();
      ctx.arc(item.x, item.y, r + 6 + Math.sin(time / 90) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = type.color;
    ctx.beginPath();
    ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.itemText;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.itemText;
    ctx.font = `900 13px ${FONT}`;
    ctx.fillText(type.symbol, item.x, item.y + 1);
  }
}

// 母艦のレーザー。予告の間は細く点滅する線、そのあと太い光の柱
function drawLasers(ctx: CanvasRenderingContext2D, state: ShooterState, time: number) {
  for (const laser of state.lasers) {
    const height = FIELD_HEIGHT - laser.top;
    if (laser.warn > 0) {
      ctx.globalAlpha = Math.floor(time / 80) % 2 === 0 ? 0.8 : 0.35;
      ctx.fillStyle = COLORS.laserWarn;
      ctx.fillRect(laser.x - 1.5, laser.top, 3, height);
    } else {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = COLORS.laser;
      ctx.fillRect(laser.x - laser.width / 2 - 4, laser.top, laser.width + 8, height);
      ctx.globalAlpha = 0.95;
      ctx.fillRect(laser.x - laser.width / 2, laser.top, laser.width, height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(laser.x - laser.width / 6, laser.top, laser.width / 3, height);
    }
  }
  ctx.globalAlpha = 1;
}

// 突進機がねらっている間、突進する先への線を出す
function drawRamAim(ctx: CanvasRenderingContext2D, state: ShooterState, time: number) {
  for (const enemy of state.enemies) {
    const info = enemy.boss;
    if (info?.type !== "rammer" || info.mode !== 1) continue;
    ctx.globalAlpha = Math.floor(time / 70) % 2 === 0 ? 0.8 : 0.3;
    ctx.strokeStyle = COLORS.laserWarn;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(info.tx, info.ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(info.tx, info.ty, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBossBar(ctx: CanvasRenderingContext2D, state: ShooterState) {
  const health = bossHealth(state);
  if (!health) return;
  const x = 48;
  const y = 12;
  const width = FIELD_WIDTH - x - 16;
  ctx.fillStyle = COLORS.bossBarBack;
  ctx.fillRect(x, y, width, 6);
  ctx.fillStyle = COLORS.bossBar;
  ctx.fillRect(x, y, width * Math.max(0, health.hp / health.maxHp), 6);
  ctx.font = `800 11px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.bossBar;
  ctx.fillText("BOSS", 12, y + 3);
}

// width は Canvas の表示幅（CSS px）。ctx には devicePixelRatio の拡大をかけておく。time は点滅やちらつき用（ms）
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: ShooterState,
  effects: CanvasEffects,
  time: number,
) {
  const scale = width / FIELD_WIDTH;
  ctx.save();
  ctx.scale(scale, scale);
  drawBackground(ctx, time / 1000);

  ctx.save();
  applyShake(ctx, effects);
  drawBullets(ctx, state);
  drawLasers(ctx, state, time);
  drawRamAim(ctx, state, time);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, state, time);
  drawBeam(ctx, state, time);
  drawItems(ctx, state, time);
  if (state.phase !== "over") drawPlayer(ctx, state, time);
  // 敵の弾は見落とさないよう、いちばん上に描く
  drawEnemyBullets(ctx, state);
  drawCanvasEffects(ctx, effects);
  ctx.restore();

  drawBossBar(ctx, state);
  ctx.restore();
}
