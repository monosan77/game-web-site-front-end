import { COLS, ROWS } from "@/app/play/[slug]/_games/toride/constants";
import type { Point } from "@/app/play/[slug]/_games/toride/logic";
import type { Stage } from "@/app/play/[slug]/_games/toride/stages";

// 絵はすべて、1マスを 40 とした大きさで描く（拡大・縮小は呼ぶ側で行う）
export const UNIT = 40;

type Ctx = CanvasRenderingContext2D;

// マスの座標を、絵の座標に直す。swap は横長の画面（縦と横を入れかえて描く）
export const toField = ({ x, y }: Point, swap: boolean): Point => ({
  x: ((swap ? y : x) + 0.5) * UNIT,
  y: ((swap ? x : y) + 0.5) * UNIT,
});

export const fieldSize = (swap: boolean) => ({
  width: (swap ? ROWS : COLS) * UNIT,
  height: (swap ? COLS : ROWS) * UNIT,
});

export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function shape(ctx: Ctx, points: readonly (readonly [number, number])[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

// 場所ごとに決まった 0〜1 の値（描き直しても飾りの位置が変わらないように）
const noise = (x: number, y: number, n = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

function drawTree(ctx: Ctx, x: number, y: number, seed: number) {
  const s = 0.92 + seed * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 2, 14, 14, 5, "rgba(20, 60, 30, 0.28)");
  box(ctx, -3, 4, 6, 11, 2, "#8a5a33");
  ellipse(ctx, 0, 0, 15, 13, "#2f8f4a");
  ellipse(ctx, -1, -6, 12, 10.5, "#3fa65a");
  ellipse(ctx, -3, -10, 7.5, 6, "#5fc073");
  if (seed > 0.6) {
    ellipse(ctx, 6, -2, 2, 2, "#ef4444");
    ellipse(ctx, -7, 1, 2, 2, "#ef4444");
  }
  ctx.restore();
}

function drawRock(ctx: Ctx, x: number, y: number, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(seed > 0.5 ? 1 : -1, 1);
  ellipse(ctx, 1, 11, 15, 5, "rgba(40, 50, 40, 0.28)");
  shape(
    ctx,
    [
      [-14, 11],
      [-13, 0],
      [-5, -9],
      [6, -8],
      [13, 1],
      [14, 11],
    ],
    "#8b93a1",
  );
  shape(
    ctx,
    [
      [-13, 0],
      [-5, -9],
      [6, -8],
      [1, 0],
      [-6, 3],
    ],
    "#b4bcc8",
  );
  shape(
    ctx,
    [
      [1, 0],
      [6, -8],
      [13, 1],
      [14, 11],
      [4, 11],
    ],
    "#737b8a",
  );
  ctx.restore();
}

// 城（ゴール）。hurt は攻められた直後の赤い光（0〜1）
export function drawCastle(ctx: Ctx, x: number, y: number, hurt: number) {
  ctx.save();
  ctx.translate(x, y - 5);
  ellipse(ctx, 0, 21, 25, 6, "rgba(30, 41, 59, 0.3)");
  const stone = hurt > 0 ? "#fecaca" : "#e2e8f0";
  const shade = hurt > 0 ? "#f87171" : "#b6c2d2";
  for (const side of [-1, 1]) {
    box(ctx, side * 17 - 6, -9, 12, 30, 2, shade);
    box(ctx, side * 17 - 6, -9, 8, 30, 2, stone);
    shape(
      ctx,
      [
        [side * 17 - 8, -8],
        [side * 17, -24],
        [side * 17 + 8, -8],
      ],
      "#2563eb",
    );
    shape(
      ctx,
      [
        [side * 17 - 8, -8],
        [side * 17, -24],
        [side * 17 - 1, -8],
      ],
      "#60a5fa",
    );
  }
  box(ctx, -13, -4, 26, 25, 1, stone);
  for (let i = 0; i < 4; i++) box(ctx, -13 + i * 7.2, -9, 4.4, 6, 1, stone);
  ctx.fillStyle = "#7c4a21";
  ctx.beginPath();
  ctx.roundRect(-7, 6, 14, 15, [7, 7, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.lineTo(0, 21);
  ctx.stroke();
  ctx.fillStyle = "#64748b";
  ctx.fillRect(-0.6, -27, 1.2, 18);
  shape(
    ctx,
    [
      [0.6, -27],
      [11, -23.5],
      [0.6, -20],
    ],
    "#f43f5e",
  );
  ctx.restore();
}

// 動かない地形（草・道・飾り）。大きさが変わったときだけ描き直す
export function drawField(ctx: Ctx, stage: Stage, swap: boolean) {
  const { width, height } = fieldSize(swap);
  const cols = width / UNIT;
  const rows = height / UNIT;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      ctx.fillStyle = stage.ground[(x + y) % 2];
      ctx.fillRect(x * UNIT, y * UNIT, UNIT + 0.5, UNIT + 0.5);
      if (noise(x, y) > 0.55) {
        const gx = (x + 0.2 + noise(x, y, 1) * 0.6) * UNIT;
        const gy = (y + 0.3 + noise(x, y, 2) * 0.5) * UNIT;
        if (noise(x, y, 3) > 0.7) {
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            ellipse(ctx, gx + Math.cos(a) * 2.2, gy + Math.sin(a) * 2.2, 1.6, 1.6, "#ffffff");
          }
          ellipse(ctx, gx, gy, 1.5, 1.5, "#facc15");
        } else {
          ctx.strokeStyle = "rgba(30, 100, 50, 0.3)";
          ctx.lineWidth = 1.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (const d of [-3, 0, 3]) {
            ctx.moveTo(gx + d * 0.6, gy + 3);
            ctx.lineTo(gx + d, gy - 2 - (d === 0 ? 2 : 0));
          }
          ctx.stroke();
        }
      }
    }
  }

  // 道。すべての道のふちを先に描き、合わさるところをなめらかにつなぐ
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [lineWidth, color, dy] of [
    [35, "rgba(60, 80, 30, 0.25)", 2.5],
    [33, "#b78a55", 0],
    [28, "#e8cb95", 0],
    [16, "#efd7a8", 0],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    for (const points of stage.paths) {
      ctx.beginPath();
      points.forEach(([x, y], i) => {
        const p = toField({ x, y }, swap);
        if (i === 0) ctx.moveTo(p.x, p.y + dy);
        else ctx.lineTo(p.x, p.y + dy);
      });
      ctx.stroke();
    }
  }
  for (const points of stage.paths) {
    points.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = points[i];
      const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
      for (let k = 0; k < n; k++) {
        const p = toField({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n }, swap);
        const ox = (noise(p.x, p.y) - 0.5) * 20;
        const oy = (noise(p.x, p.y, 1) - 0.5) * 20;
        ellipse(ctx, p.x + ox, p.y + oy, 1.6 + noise(p.x, p.y, 2) * 1.4, 1.3, "rgba(150, 105, 55, 0.35)");
      }
    });
    // 敵の入口の矢印
    const [a, b] = points.map(([x, y]) => toField({ x, y }, swap));
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(a.x + Math.cos(angle) * 38, a.y + Math.sin(angle) * 38);
    ctx.rotate(angle);
    for (const [dx, alpha] of [
      [0, 0.55],
      [9, 0.9],
    ]) {
      ctx.strokeStyle = `rgba(225, 29, 72, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(dx - 4, -7);
      ctx.lineTo(dx + 3, 0);
      ctx.lineTo(dx - 4, 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  const markAt = (x: number, y: number) => stage.decor[swap ? x : y]?.[swap ? y : x] ?? ".";
  // 池は、となりのマスとつなげて描く
  for (const [grow, color, dy] of [
    [2, "#d9c690", 0],
    [-1, "#38a5d8", 0],
    [-4, "#67c5ee", 1.5],
  ] as const) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (markAt(x, y) !== "W") continue;
        const link = 12;
        const l = markAt(x - 1, y) === "W" ? link : 3 - grow;
        const r = markAt(x + 1, y) === "W" ? link : 3 - grow;
        const t = markAt(x, y - 1) === "W" ? link : 4 - grow;
        const b = markAt(x, y + 1) === "W" ? link : 4 - grow;
        const left = x * UNIT + (l === link ? -link : l);
        const top = y * UNIT + (t === link ? -link : t) + dy;
        const right = (x + 1) * UNIT + (r === link ? link : -r);
        const bottom = (y + 1) * UNIT + (b === link ? link : -b);
        box(ctx, left, top, right - left, bottom - top - dy, 12, color);
      }
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const mark = markAt(x, y);
      const cx = (x + 0.5) * UNIT;
      const cy = (y + 0.5) * UNIT;
      if (mark === "T") drawTree(ctx, cx + (noise(x, y, 5) - 0.5) * 6, cy + 1, noise(x, y, 6));
      if (mark === "R") drawRock(ctx, cx, cy + 2, noise(x, y, 6));
      if (mark === "W") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 2);
        ctx.quadraticCurveTo(cx - 4, cy - 5, cx, cy - 2);
        ctx.quadraticCurveTo(cx + 4, cy + 1, cx + 8, cy - 2);
        ctx.stroke();
      }
    }
  }
}
