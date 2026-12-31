import { drawCastle, drawField, ellipse, fieldSize, toField, UNIT } from "@/app/play/[slug]/_games/toride/drawField";
import { drawEnemy } from "@/app/play/[slug]/_games/toride/drawEnemies";
import { drawTower } from "@/app/play/[slug]/_games/toride/drawTowers";
import { ENEMIES } from "@/app/play/[slug]/_games/toride/enemies";
import {
  canBuildAt,
  statsOf,
  towerAt,
  type Battle,
  type Enemy,
  type Point,
} from "@/app/play/[slug]/_games/toride/logic";
import type { Stage } from "@/app/play/[slug]/_games/toride/stages";
import { TOWERS, type TowerKind } from "@/app/play/[slug]/_games/toride/towers";
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import { COLS, ROWS } from "@/app/play/[slug]/_games/toride/constants";

type Ctx = CanvasRenderingContext2D;

// 一瞬で消える光の線（魔法）。from・to は絵の座標
export type Beam = { from: Point; to: Point; color: string; width: number; age: number; life: number };

export type Scene = {
  battle: Battle;
  swap: boolean;
  selected: { x: number; y: number } | null;
  choice: TowerKind | null;
  effects: CanvasEffects;
  beams: Beam[];
  // 城が攻められてからの時間（秒）
  hurt: number;
  time: number;
};

// 地形は動かないので、1枚の絵にしておいて使いまわす
export function renderField(stage: Stage, swap: boolean, scale: number): HTMLCanvasElement {
  const { width, height } = fieldSize(swap);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(scale, scale);
    drawField(ctx, stage, swap);
  }
  return canvas;
}

function drawRange(ctx: Ctx, at: Point, range: number, color: string) {
  ctx.beginPath();
  ctx.arc(at.x, at.y, range * UNIT, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHealth(ctx: Ctx, enemy: Enemy, at: Point) {
  const type = ENEMIES[enemy.kind];
  if (enemy.hp >= enemy.maxHp && !type.boss) return;
  const width = type.boss ? 54 : 24;
  const y = at.y - (type.flying ? 32 : type.size * 40 + 12) - (type.boss ? 22 : 0);
  ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
  ctx.beginPath();
  ctx.roundRect(at.x - width / 2 - 1.5, y - 1.5, width + 3, 7, 3);
  ctx.fill();
  const rate = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.fillStyle = rate > 0.5 ? "#4ade80" : rate > 0.25 ? "#facc15" : "#fb7185";
  ctx.beginPath();
  ctx.roundRect(at.x - width / 2, y, Math.max(1.5, width * rate), 4, 2);
  ctx.fill();
}

function drawEnemyWithState(ctx: Ctx, enemy: Enemy, swap: boolean, time: number) {
  const at = toField(enemy, swap);
  const { size, flying } = ENEMIES[enemy.kind];
  const radius = size * UNIT;
  const dirX = swap ? enemy.dir.y : enemy.dir.x;
  ctx.save();
  ctx.translate(at.x, at.y);
  if (enemy.weakenLeft > 0) ellipse(ctx, 0, radius * 0.8, radius * 1.3, radius * 0.55, "rgba(129, 140, 248, 0.55)");
  if (enemy.slowLeft > 0) ellipse(ctx, 0, radius * 0.8, radius * 1.1, radius * 0.45, "rgba(186, 230, 253, 0.85)");
  const frozen = enemy.stunLeft > 0;
  drawEnemy(ctx, {
    kind: enemy.kind,
    facing: dirX < -0.1 ? -1 : 1,
    time: frozen ? enemy.id : time * (enemy.slowLeft > 0 ? 0.6 : 1) + enemy.id * 0.7,
  });
  const bodyY = flying ? -12 : 0;
  if (enemy.flash > 0) {
    ctx.globalAlpha = enemy.flash * 6;
    ellipse(ctx, 0, bodyY, radius, radius * 0.9, "#ffffff");
    ctx.globalAlpha = 1;
  }
  if (enemy.slowLeft > 0) {
    ctx.fillStyle = "#e0f2fe";
    for (const [x, y] of [
      [-0.9, -0.2],
      [0.85, -0.5],
      [0.5, 0.7],
    ])
      ctx.fillRect(x * radius - 1.5, y * radius + bodyY - 1.5, 3, 3);
  }
  if (enemy.meltLeft > 0) {
    for (let i = 0; i < 3; i++) {
      const drop = (time * 1.5 + i / 3) % 1;
      ellipse(ctx, (i - 1) * radius * 0.7, bodyY + drop * radius, 2, 2.6, `rgba(74, 222, 128, ${1 - drop})`);
    }
  }
  if (frozen) {
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      ellipse(ctx, Math.cos(a) * radius * 0.8, bodyY - radius * 1.1 + Math.sin(a) * 3, 2.2, 2.2, "#fde047");
    }
  }
  ctx.restore();
}

// 砦を置けるマスに印を出す
function drawBuildable(ctx: Ctx, battle: Battle, swap: boolean) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!canBuildAt(battle, x, y)) continue;
      const p = toField({ x, y }, swap);
      ctx.beginPath();
      ctx.roundRect(p.x - 17, p.y - 17, 34, 34, 7);
      ctx.fill();
    }
  }
}

export function drawScene(ctx: Ctx, field: HTMLCanvasElement, scene: Scene) {
  const { battle, swap, selected, choice, effects, beams, hurt, time } = scene;
  const { width, height } = fieldSize(swap);
  ctx.save();
  applyShake(ctx, effects);
  ctx.drawImage(field, 0, 0, width, height);

  const tower = selected && towerAt(battle, selected.x, selected.y);
  if (selected && !tower) drawBuildable(ctx, battle, swap);
  if (selected) {
    const at = toField(selected, swap);
    if (tower) drawRange(ctx, at, statsOf(battle, tower).range, TOWERS[tower.kind].color);
    else if (choice) {
      drawRange(ctx, at, statsOf(battle, { kind: choice, level: 1, branch: null }).range, TOWERS[choice].color);
    }
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(at.x - 18, at.y - 18, 36, 36, 8);
    ctx.stroke();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // 下にあるものほど手前に描く
  const things: { y: number; draw: () => void }[] = [];
  for (const t of battle.towers) {
    const at = toField(t, swap);
    things.push({
      y: at.y + 4,
      draw: () => {
        ctx.save();
        ctx.translate(at.x, at.y);
        const angle = swap ? Math.PI / 2 - t.angle : t.angle;
        drawTower(ctx, { kind: t.kind, level: t.level, branch: t.branch, angle, recoil: t.recoil / 0.18 }, time);
        ctx.restore();
      },
    });
  }
  const goals = new Set(battle.stage.paths.map((points) => points[points.length - 1].join(",")));
  for (const goal of goals) {
    const [x, y] = goal.split(",").map(Number);
    const at = toField({ x, y }, swap);
    things.push({ y: at.y + 14, draw: () => drawCastle(ctx, at.x, at.y, hurt < 0.25 ? 1 : 0) });
  }
  if (selected && !tower && choice) {
    const at = toField(selected, swap);
    things.push({
      y: at.y,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.translate(at.x, at.y);
        drawTower(ctx, { kind: choice, level: 1, branch: null, angle: -Math.PI / 2, recoil: 0 }, time);
        ctx.restore();
      },
    });
  }
  for (const enemy of battle.enemies) {
    const y = toField(enemy, swap).y;
    // 空の敵は、いちばん手前
    things.push({
      y: ENEMIES[enemy.kind].flying ? y + 1000 : y,
      draw: () => drawEnemyWithState(ctx, enemy, swap, time),
    });
  }
  things.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());
  for (const enemy of battle.enemies) drawHealth(ctx, enemy, toField(enemy, swap));

  for (const shot of battle.shots) {
    const at = toField(shot, swap);
    const goal = toField(shot.goal, swap);
    const from = toField(shot.from, swap);
    if (shot.kind === "archer") {
      ctx.save();
      ctx.translate(at.x, at.y - 8);
      ctx.rotate(Math.atan2(goal.y - at.y, goal.x - at.x));
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-9, -1, 14, 2);
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(4, -3);
      ctx.lineTo(4, 3);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-10, -2.2, 4, 4.4);
      ctx.restore();
    } else if (shot.kind === "cannon") {
      // 山なりに飛ぶ
      const total = Math.hypot(goal.x - from.x, goal.y - from.y) || 1;
      const t = Math.min(1, Math.hypot(at.x - from.x, at.y - from.y) / total);
      const lift = Math.sin(t * Math.PI) * 22 + 6 * (1 - t);
      ellipse(ctx, at.x, at.y + 5, 4.5, 2.4, "rgba(30, 41, 59, 0.3)");
      ellipse(ctx, at.x, at.y - lift, 5.6, 5.6, "#1e293b");
      ellipse(ctx, at.x - 1.6, at.y - lift - 1.8, 1.7, 1.7, "#94a3b8");
    } else {
      ellipse(ctx, at.x, at.y - 8, 6, 6, "rgba(125, 211, 252, 0.5)");
      ellipse(ctx, at.x, at.y - 8, 3.6, 3.6, "#f0f9ff");
    }
  }

  ctx.lineCap = "round";
  for (const { from, to, color, width: beamWidth, age, life } of beams) {
    const t = 1 - age / life;
    const line = (style: string, w: number) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = w * t;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    };
    ctx.globalAlpha = 0.45 * t;
    line(color, beamWidth * 2.6);
    ctx.globalAlpha = t;
    line(color, beamWidth);
    line("#ffffff", beamWidth * 0.45);
  }
  ctx.globalAlpha = 1;
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
