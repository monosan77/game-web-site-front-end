import { box, ellipse, shape } from "@/app/play/[slug]/_games/toride/drawField";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/toride/enemies";

type Ctx = CanvasRenderingContext2D;

export type EnemyLook = {
  kind: EnemyKind;
  // 右向きなら 1、左向きなら -1
  facing: number;
  // 動きの時間（敵ごとにずらす）
  time: number;
};

function eyes(ctx: Ctx, x: number, y: number, gap: number, r: number) {
  for (const side of [-1, 1]) {
    ellipse(ctx, x + side * gap, y, r, r * 1.25, "#1e293b");
    ellipse(ctx, x + side * gap + r * 0.3, y - r * 0.45, r * 0.38, r * 0.45, "#ffffff");
  }
}

function smile(ctx: Ctx, x: number, y: number, r: number) {
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, 0.25, Math.PI - 0.25);
  ctx.stroke();
}

function slime(ctx: Ctx, time: number, dark: string, light: string, crown: boolean) {
  // ぷるんとはねる
  const hop = Math.abs(Math.sin(time * 5));
  const squash = 1 - (1 - hop) * 0.14;
  ctx.save();
  ctx.translate(0, 11 - hop * 4);
  ctx.scale(2 - squash, squash);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.bezierCurveTo(-15, -14, -6, -21, 0, -23);
  ctx.bezierCurveTo(6, -21, 15, -14, 13, 0);
  ctx.quadraticCurveTo(0, 4, -13, 0);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-10.5, -2.5);
  ctx.bezierCurveTo(-12, -13, -5, -18.5, 0, -20.5);
  ctx.bezierCurveTo(5, -18, 11, -13, 10, -4);
  ctx.quadraticCurveTo(0, 0, -10.5, -2.5);
  ctx.fill();
  ellipse(ctx, -5, -14, 2.6, 3.6, "rgba(255, 255, 255, 0.75)");
  eyes(ctx, 0, -8.5, 4.4, 2);
  smile(ctx, 0, -6, 2.6);
  for (const side of [-1, 1]) ellipse(ctx, side * 8.2, -5.2, 1.9, 1.2, "rgba(244, 63, 94, 0.45)");
  if (crown) {
    shape(
      ctx,
      [
        [-8, -19],
        [-9, -29],
        [-4, -24],
        [0, -31],
        [4, -24],
        [9, -29],
        [8, -19],
      ],
      "#f59e0b",
    );
    box(ctx, -8, -21.5, 16, 3, 1, "#fde047");
    ellipse(ctx, 0, -25, 1.6, 1.9, "#e11d48");
  }
  ctx.restore();
}

function boar(ctx: Ctx, time: number) {
  const run = Math.sin(time * 16);
  for (const [x, phase] of [
    [-7, 1],
    [-3, -1],
    [4, 1],
    [8, -1],
  ])
    box(ctx, x - 1.6 + run * phase * 2, 5, 3.4, 7, 1.5, "#5b3417");
  ctx.save();
  ctx.translate(0, Math.abs(run) * -1.6);
  ellipse(ctx, -1, 0, 13, 9, "#8a5429");
  ellipse(ctx, -2, -3, 10.5, 6, "#a86a38");
  shape(
    ctx,
    [
      [-11, -5],
      [-7, -12],
      [-4, -8],
      [0, -13],
      [3, -8],
      [6, -10],
      [6, -4],
    ],
    "#5b3417",
  );
  ellipse(ctx, 10, 1, 7, 6.4, "#a86a38");
  ellipse(ctx, 15.6, 2.4, 2.8, 3.4, "#f0a58f");
  ellipse(ctx, 16.4, 2, 0.8, 1.1, "#7f1d1d");
  shape(
    ctx,
    [
      [12, 5],
      [15.5, 0.5],
      [15, 6],
    ],
    "#fffbeb",
  );
  ellipse(ctx, 10.6, -1.4, 1.6, 2, "#1e293b");
  ellipse(ctx, 11.1, -2.1, 0.6, 0.7, "#ffffff");
  ctx.strokeStyle = "#5b3417";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -4.6);
  ctx.lineTo(12.4, -3.4);
  ctx.stroke();
  ctx.restore();
}

function bat(ctx: Ctx, time: number) {
  const flap = Math.sin(time * 13);
  ctx.save();
  ctx.translate(0, -12 + Math.sin(time * 4) * 2.5);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.fillStyle = "#6d4bb3";
    ctx.beginPath();
    ctx.moveTo(4, -1);
    ctx.quadraticCurveTo(12, -12 * flap - 4, 21, -7 * flap);
    ctx.quadraticCurveTo(17, 1 - 3 * flap, 15, 5 - 3 * flap);
    ctx.quadraticCurveTo(11, 1, 9, 6 - flap);
    ctx.quadraticCurveTo(7, 3, 4, 5);
    ctx.fill();
    shape(
      ctx,
      [
        [2, -7],
        [6.5, -14],
        [7.5, -5],
      ],
      "#4c2f8a",
    );
    ctx.restore();
  }
  ellipse(ctx, 0, 0, 8.6, 8.4, "#4c2f8a");
  ellipse(ctx, 0, 1.6, 6, 5.6, "#8f70d6");
  eyes(ctx, 0, -1.6, 3.4, 1.9);
  for (const side of [-1, 1])
    shape(
      ctx,
      [
        [side * 2.6 - 1, 3],
        [side * 2.6 + 1, 3],
        [side * 2.6, 6],
      ],
      "#ffffff",
    );
  ctx.restore();
}

function turtle(ctx: Ctx, time: number) {
  const walk = Math.sin(time * 5);
  ellipse(ctx, -8 + walk, 9, 3.8, 3.2, "#65a30d");
  ellipse(ctx, 7 - walk, 9, 3.8, 3.2, "#65a30d");
  ellipse(ctx, 14 + walk * 0.5, 2, 6, 5.6, "#84cc16");
  ellipse(ctx, 15.6 + walk * 0.5, 0.6, 1.4, 1.8, "#1e293b");
  ellipse(ctx, 16 + walk * 0.5, 0, 0.5, 0.6, "#ffffff");
  // 鉄のこうら
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.arc(-1, 7, 14.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.beginPath();
  ctx.arc(-1.6, 6, 12.4, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(-4, 2, 6, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  box(ctx, -16.5, 5, 31, 4.4, 2, "#334155");
  for (const x of [-11, -1, 9]) ellipse(ctx, x, 7.2, 1.3, 1.3, "#e2e8f0");
  shape(
    ctx,
    [
      [-3.4, -7],
      [-1, -14],
      [1.4, -7],
    ],
    "#e2e8f0",
  );
}

function mushroom(ctx: Ctx, time: number) {
  const sway = Math.sin(time * 6);
  ctx.save();
  ctx.rotate(sway * 0.07);
  box(ctx, -6.5, -3, 13, 15, 6, "#fef3c7");
  eyes(ctx, 0, 3.4, 3, 1.6);
  smile(ctx, 0, 5.6, 2);
  ctx.fillStyle = "#db2777";
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.bezierCurveTo(-15, -20, 15, -20, 15, 0);
  ctx.quadraticCurveTo(0, 5, -15, 0);
  ctx.fill();
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.moveTo(-13, -2.5);
  ctx.bezierCurveTo(-12, -17.5, 7, -18, 11, -7);
  ctx.quadraticCurveTo(-3, -2, -13, -2.5);
  ctx.fill();
  // 回復役と分かる十字
  box(ctx, -1.8, -13, 3.6, 10.4, 1, "#ffffff");
  box(ctx, -5.2, -9.6, 10.4, 3.6, 1, "#ffffff");
  ctx.restore();
}

// 敵を1体描く。(0, 0) がいる場所。大きさは種類ごとに決まる
export function drawEnemy(ctx: Ctx, { kind, facing, time }: EnemyLook) {
  const type = ENEMIES[kind];
  // 絵は、体の大きさ 0.33 マスを基準に描いてある
  const scale = type.size / 0.33;
  ctx.save();
  ellipse(ctx, 0, 11 * scale, (type.flying ? 9 : 12) * scale, 4 * scale, "rgba(30, 41, 59, 0.25)");
  ctx.scale(scale, scale);
  if (kind === "slime") slime(ctx, time, "#0284c7", "#38bdf8", false);
  else if (kind === "miniSlime") slime(ctx, time * 1.3, "#0d9488", "#5eead4", false);
  else if (kind === "bigSlime") slime(ctx, time * 0.8, "#0f766e", "#2dd4bf", false);
  else if (kind === "king") slime(ctx, time * 0.6, "#7e22ce", "#c084fc", true);
  else if (kind === "bat") bat(ctx, time);
  else if (kind === "mushroom") mushroom(ctx, time);
  else {
    ctx.scale(facing, 1);
    if (kind === "boar") boar(ctx, time);
    else turtle(ctx, time);
  }
  ctx.restore();
}
