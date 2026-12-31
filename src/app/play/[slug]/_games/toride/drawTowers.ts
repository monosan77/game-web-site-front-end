import { box, ellipse, shape } from "@/app/play/[slug]/_games/toride/drawField";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/toride/towers";

type Ctx = CanvasRenderingContext2D;

export type TowerLook = {
  kind: TowerKind;
  level: number;
  branch: Branch | null;
  // 狙っている向き（ラジアン。画面の向きに直したもの）
  angle: number;
  // 撃った直後の動き（1 → 0）
  recoil: number;
};

function arrowTower(ctx: Ctx, { level, branch, angle, recoil }: TowerLook) {
  const top = -12 - level * 2;
  shape(
    ctx,
    [
      [-10, 10],
      [-8, top + 6],
      [8, top + 6],
      [10, 10],
    ],
    "#a9713f",
  );
  shape(
    ctx,
    [
      [-10, 10],
      [-8, top + 6],
      [-1, top + 6],
      [-1, 10],
    ],
    "#c98f56",
  );
  ctx.strokeStyle = "#7a4d26";
  ctx.lineWidth = 1;
  for (const y of [-2, 4]) {
    ctx.beginPath();
    ctx.moveTo(-9, y);
    ctx.lineTo(9, y);
    ctx.stroke();
  }
  box(ctx, -12, top + 2, 24, 7, 2, "#8a5a33");
  // 屋根
  const roof =
    branch === "a" ? ["#f59e0b", "#fcd34d"] : branch === "b" ? ["#0f766e", "#2dd4bf"] : ["#15803d", "#4ade80"];
  shape(
    ctx,
    [
      [-13, top + 3],
      [0, top - 12 - level],
      [13, top + 3],
    ],
    roof[0],
  );
  shape(
    ctx,
    [
      [-13, top + 3],
      [0, top - 12 - level],
      [-2, top + 3],
    ],
    roof[1],
  );
  // 弓
  ctx.save();
  ctx.translate(0, top + 5);
  ctx.rotate(angle);
  const size = branch === "b" ? 11 : 8;
  const bows = branch === "a" ? [-3.5, 3.5] : [0];
  for (const dy of bows) {
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(3, dy, size, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const pull = recoil > 0 ? 0 : -4;
    ctx.moveTo(3 + Math.cos(1.1) * size, dy - Math.sin(1.1) * size);
    ctx.lineTo(3 + Math.cos(1.1) * size + pull, dy);
    ctx.lineTo(3 + Math.cos(1.1) * size, dy + Math.sin(1.1) * size);
    ctx.stroke();
    if (recoil <= 0) box(ctx, 2, dy - 0.8, size + 4, 1.6, 0.8, "#fde68a");
  }
  ctx.restore();
}

function cannonTower(ctx: Ctx, { level, branch, angle, recoil }: TowerLook) {
  // 石の台
  ellipse(ctx, 0, 5, 14, 9, "#78716c");
  box(ctx, -14, -3, 28, 9, 2, "#78716c");
  ellipse(ctx, 0, -3, 14, 9, "#a8a29e");
  ellipse(ctx, 0, -3, 10.5, 6.5, "#8c857d");
  ctx.save();
  ctx.translate(0, -6);
  ctx.rotate(angle);
  ctx.translate(-recoil * 5, 0);
  const w = 7.5 + level * 0.9 + (branch === "a" ? 4 : 0);
  const long = 15 + level + (branch === "a" ? 1 : 0);
  const metal =
    branch === "b" ? ["#1d4ed8", "#60a5fa"] : branch === "a" ? ["#7f1d1d", "#dc2626"] : ["#334155", "#64748b"];
  box(ctx, -8, -w / 2 - 1, 11, w + 2, 5, metal[0]);
  box(ctx, -4, -w / 2, long, w, 2, metal[0]);
  box(ctx, -4, -w / 2 + 1, long, w * 0.36, 1.5, metal[1]);
  box(ctx, long - 7, -w / 2 - 1.4, 4, w + 2.8, 1.4, branch ? "#fbbf24" : "#1e293b");
  ellipse(ctx, long - 3.4, 0, 1.4, w * 0.36, "#0f172a");
  ctx.restore();
}

function iceTower(ctx: Ctx, { level, branch, recoil }: TowerLook, time: number) {
  ellipse(ctx, 0, 6, 13, 7, "#94b8cf");
  ellipse(ctx, 0, 4, 12, 6, "#e0f2fe");
  const h = 18 + level * 3 + (branch ? 4 : 0) + recoil * 3;
  const main = branch === "b" ? ["#4f46e5", "#a5b4fc", "#e0e7ff"] : ["#0284c7", "#7dd3fc", "#e0f2fe"];
  const crystal = (x: number, base: number, width: number, height: number) => {
    shape(
      ctx,
      [
        [x - width, base - height * 0.25],
        [x, base - height],
        [x + width, base - height * 0.25],
        [x, base],
      ],
      main[0],
    );
    shape(
      ctx,
      [
        [x - width, base - height * 0.25],
        [x, base - height],
        [x, base],
      ],
      main[1],
    );
    shape(
      ctx,
      [
        [x - width * 0.5, base - height * 0.42],
        [x - width * 0.1, base - height * 0.85],
        [x - width * 0.15, base - height * 0.4],
      ],
      main[2],
    );
  };
  crystal(-8, 7, 4.5, h * 0.55);
  crystal(8, 7, 4.5, h * 0.6);
  crystal(0, 9, 7, h);
  if (branch === "a") {
    ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, -4, 15, a, a + 1.1);
      ctx.stroke();
    }
  }
}

function magicTower(ctx: Ctx, { level, branch, recoil }: TowerLook, time: number) {
  const top = -10 - level * 2;
  shape(
    ctx,
    [
      [-9, 10],
      [-6, top],
      [6, top],
      [9, 10],
    ],
    "#6d5a9c",
  );
  shape(
    ctx,
    [
      [-9, 10],
      [-6, top],
      [0, top],
      [-1, 10],
    ],
    "#9a86cc",
  );
  box(ctx, -8.5, top - 2, 17, 5, 2, "#4c3a78");
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.roundRect(-2.5, -3, 5, 8, [2.5, 2.5, 0, 0]);
  ctx.fill();
  const orb =
    branch === "a" ? ["#f59e0b", "#fef3c7"] : branch === "b" ? ["#16a34a", "#dcfce7"] : ["#a855f7", "#f3e8ff"];
  const y = top - 10 + Math.sin(time * 2.4) * 1.4;
  const r = 5.5 + level * 0.5 + (branch ? 1.4 : 0) + recoil * 2.5;
  ctx.save();
  ctx.globalAlpha *= 0.35;
  ellipse(ctx, 0, y, r + 4, r + 4, orb[0]);
  ctx.restore();
  ellipse(ctx, 0, y, r, r, orb[0]);
  ellipse(ctx, -r * 0.3, y - r * 0.3, r * 0.42, r * 0.42, orb[1]);
  if (branch) {
    for (let i = 0; i < 3; i++) {
      const a = time * 1.8 + (i * Math.PI * 2) / 3;
      ellipse(ctx, Math.cos(a) * 13, y + Math.sin(a) * 4.5, 1.8, 1.8, orb[1]);
    }
  }
}

// 砦を1つ描く。(0, 0) がマスの中心
export function drawTower(ctx: Ctx, look: TowerLook, time: number) {
  ellipse(ctx, 1, 10, 17, 8, "rgba(20, 40, 30, 0.28)");
  ellipse(ctx, 0, 8, 16, 8, look.branch ? "#d6a21e" : "#9ca3af");
  ellipse(ctx, 0, 6.5, 14.5, 7, look.branch ? "#fde68a" : "#d1d5db");
  if (look.kind === "archer") arrowTower(ctx, look);
  else if (look.kind === "cannon") cannonTower(ctx, look);
  else if (look.kind === "ice") iceTower(ctx, look, time);
  else magicTower(ctx, look, time);
  // 段階の印。進化したら星
  if (look.branch) {
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 2.6 : 5.8;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * r, 14 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  } else {
    for (let i = 0; i < look.level; i++) {
      const x = (i - (look.level - 1) / 2) * 7;
      ellipse(ctx, x, 14, 3.2, 3.2, "#78350f");
      ellipse(ctx, x, 14, 2.1, 2.1, "#fde047");
    }
  }
}
