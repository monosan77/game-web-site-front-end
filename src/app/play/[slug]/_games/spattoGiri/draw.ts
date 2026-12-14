// スパッと斬りの描画（Canvas）。座標は FIELD_WIDTH × FIELD_HEIGHT の単位で描き、呼び出し側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import { FIELD_HEIGHT, FIELD_WIDTH, LIVES, TRAIL_LIFE } from "@/app/play/[slug]/_games/spattoGiri/constants";
import type { Half, Item, SliceState } from "@/app/play/[slug]/_games/spattoGiri/logic";
import type { SwipePoint } from "@/app/play/[slug]/_games/useSwipeTrail";

const FONT = "system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif";

// 野菜の見た目: 皮の色・影の色・切り口の色・切り口の模様の色
type Veggie = { name: string; skin: string; shade: string; inside: string; core: string };
export const VEGGIES: Veggie[] = [
  { name: "トマト", skin: "#ef4444", shade: "#b91c1c", inside: "#fca5a5", core: "#fde68a" },
  { name: "みかん", skin: "#fb923c", shade: "#ea580c", inside: "#fed7aa", core: "#fdba74" },
  { name: "なす", skin: "#7e22ce", shade: "#581c87", inside: "#fef9c3", core: "#d9c27a" },
  { name: "キャベツ", skin: "#bef264", shade: "#65a30d", inside: "#f7fee7", core: "#a3e635" },
  { name: "たまねぎ", skin: "#d6a35c", shade: "#a16207", inside: "#fefce8", core: "#e7e5c4" },
];

// 野菜の形。なすは縦長、ほかは丸（原点が中心、半径 r）
function veggiePath(ctx: CanvasRenderingContext2D, kind: number, r: number) {
  ctx.beginPath();
  if (kind === 2) ctx.ellipse(0, r * 0.08, r * 0.78, r * 1.05, 0, 0, Math.PI * 2);
  else if (kind === 3) ctx.ellipse(0, 0, r * 1.05, r * 0.95, 0, 0, Math.PI * 2);
  else ctx.arc(0, 0, r, 0, Math.PI * 2);
}

// 野菜を1つ描く（原点が中心）
function drawVeggie(ctx: CanvasRenderingContext2D, kind: number, r: number) {
  const v = VEGGIES[kind];
  const gradient = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
  gradient.addColorStop(0, v.skin);
  gradient.addColorStop(1, v.shade);
  ctx.fillStyle = gradient;
  veggiePath(ctx, kind, r);
  ctx.fill();
  ctx.strokeStyle = v.shade;
  ctx.lineWidth = 1.5;
  switch (kind) {
    case 0: {
      // トマトのへた（星形）
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const d = i % 2 === 0 ? r * 0.45 : r * 0.15;
        ctx.lineTo(Math.cos(a) * d, -r * 0.62 + Math.sin(a) * d * 0.6);
      }
      ctx.fill();
      break;
    }
    case 1: {
      // みかんの粒々と葉
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      for (let i = 0; i < 7; i++) {
        const a = i * 2.1;
        ctx.fillRect(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 2, 2);
      }
      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.ellipse(r * 0.22, -r * 0.9, r * 0.32, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 2: {
      // なすのへた
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.82, r * 0.62, r * 0.3, 0, Math.PI, 0);
      ctx.lineTo(r * 0.1, -r * 1.25);
      ctx.lineTo(-r * 0.1, -r * 1.25);
      ctx.fill();
      break;
    }
    case 3: {
      // キャベツの葉のすじ（下から広がる）と、外の葉のふち
      ctx.strokeStyle = "rgba(63, 98, 18, 0.5)";
      for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.75);
        ctx.quadraticCurveTo(Math.sin(a) * r * 0.4, 0, Math.sin(a) * r * 0.85, -Math.cos(a) * r * 0.7);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 0.72, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      break;
    }
    case 4: {
      // たまねぎのすじと、とがった先
      ctx.strokeStyle = "rgba(120, 53, 15, 0.45)";
      for (const x of [-0.45, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.abs(x) * r, r * 0.95, 0, -Math.PI / 2, Math.PI / 2, x < 0);
        ctx.stroke();
      }
      ctx.fillStyle = v.shade;
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, -r * 0.9);
      ctx.lineTo(0, -r * 1.3);
      ctx.lineTo(r * 0.18, -r * 0.9);
      ctx.fill();
      break;
    }
  }
  // つや
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.38, -r * 0.35, r * 0.2, r * 0.12, -0.7, 0, Math.PI * 2);
  ctx.fill();
}

// 切り口の模様
function drawInside(ctx: CanvasRenderingContext2D, kind: number, r: number) {
  const v = VEGGIES[kind];
  ctx.fillStyle = v.inside;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = v.core;
  ctx.strokeStyle = v.core;
  ctx.lineWidth = 1.2;
  if (kind === 3) {
    // キャベツの重なった葉
    for (const s of [0.75, 0.5, 0.25]) {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * s, r * s * 0.32, 0, Math.PI, 0);
      ctx.stroke();
    }
  } else if (kind === 0) {
    // 種
    for (const x of [-0.45, -0.15, 0.15, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x * r, 0, r * 0.07, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 4) {
    // たまねぎの輪
    for (const s of [0.65, 0.4]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * s, r * s * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // みかんの房・なすの種
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(i * r * 0.13, (i % 2 === 0 ? 1 : -1) * r * 0.26);
      ctx.stroke();
    }
  }
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, clock: number) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.kind === "bomb") {
    drawBomb(ctx, item, clock);
  } else {
    ctx.rotate(item.angle);
    drawVeggie(ctx, item.kind, item.r);
  }
  ctx.restore();
}

// 爆弾。導火線の先が火花でちらつく
function drawBomb(ctx: CanvasRenderingContext2D, item: Item, clock: number) {
  const r = item.r;
  // まわりの赤い光（危ないことが分かるように）
  const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.7);
  glow.addColorStop(0, "rgba(248, 113, 113, 0.45)");
  glow.addColorStop(1, "rgba(248, 113, 113, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(item.angle * 0.3);
  const body = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  body.addColorStop(0, "#64748b");
  body.addColorStop(1, "#0f172a");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.fillRect(-r * 0.3, -r * 1.15, r * 0.6, r * 0.3);
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.quadraticCurveTo(r * 0.3, -r * 1.6, r * 0.6, -r * 1.45);
  ctx.stroke();
  const flicker = 0.6 + 0.4 * Math.sin(clock * 40);
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(r * 0.6, -r * 1.45, 3.5 * flicker + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(r * 0.6, -r * 1.45, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // ドクロの代わりに × の印
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, -r * 0.3);
  ctx.lineTo(r * 0.3, r * 0.3);
  ctx.moveTo(r * 0.3, -r * 0.3);
  ctx.lineTo(-r * 0.3, r * 0.3);
  ctx.stroke();
}

// 切られた半分。切り口の線で野菜を半分に切り抜き、切り口を見せる
function drawHalf(ctx: CanvasRenderingContext2D, half: Half) {
  const r = half.r;
  ctx.save();
  ctx.translate(half.x, half.y);
  ctx.rotate(half.cut + half.angle);
  ctx.beginPath();
  ctx.rect(-r * 1.5, half.side > 0 ? 0 : -r * 1.5, r * 3, r * 1.5);
  ctx.clip();
  ctx.save();
  ctx.rotate(-half.cut);
  drawVeggie(ctx, half.kind, r);
  ctx.restore();
  drawInside(ctx, half.kind, r);
  ctx.restore();
}

// 指の軌跡。新しいほど太く明るい
function drawTrail(ctx: CanvasRenderingContext2D, trail: SwipePoint[], now: number) {
  if (trail.length < 2) return;
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    if (a.stroke !== b.stroke) continue;
    const life = 1 - (now - b.time) / TRAIL_LIFE;
    if (life <= 0) continue;
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.35 * life})`;
    ctx.lineWidth = 9 * life;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * life})`;
    ctx.lineWidth = 3.5 * life + 0.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

// 背景: 夜の竹林の前の、木の台
function drawBackground(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  sky.addColorStop(0, "#0f2a2e");
  sky.addColorStop(1, "#1c1917");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // 竹のシルエット
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 34 + (i % 3) * 5;
    const width = 7 + (i % 2) * 3;
    ctx.fillStyle = i % 2 === 0 ? "rgba(45, 85, 70, 0.35)" : "rgba(45, 85, 70, 0.2)";
    ctx.fillRect(x, 0, width, FIELD_HEIGHT);
    ctx.fillStyle = "rgba(15, 42, 46, 0.6)";
    for (let y = 30 + (i % 4) * 17; y < FIELD_HEIGHT; y += 70) ctx.fillRect(x - 1, y, width + 2, 2);
  }
  // 手前の台
  ctx.fillStyle = "#3f2a1d";
  ctx.fillRect(0, FIELD_HEIGHT - 18, FIELD_WIDTH, 18);
  ctx.fillStyle = "#5b3b26";
  ctx.fillRect(0, FIELD_HEIGHT - 18, FIELD_WIDTH, 3);
}

// 残りのライフ（右上）。なくしたぶんは赤い ×
function drawLives(ctx: CanvasRenderingContext2D, lives: number) {
  for (let i = 0; i < LIVES; i++) {
    const x = FIELD_WIDTH - 18 - (LIVES - 1 - i) * 22;
    const y = 18;
    const alive = i < lives;
    ctx.lineCap = "round";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = alive ? "rgba(255, 255, 255, 0.85)" : "#ef4444";
    ctx.globalAlpha = alive ? 0.5 : 1;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 6);
    ctx.lineTo(x + 6, y + 6);
    ctx.moveTo(x + 6, y - 6);
    ctx.lineTo(x - 6, y + 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  state: SliceState,
  effects: CanvasEffects,
  trail: SwipePoint[],
  now: number,
  clock: number,
  touch: boolean,
) {
  ctx.save();
  applyShake(ctx, effects);
  drawBackground(ctx);
  for (const half of state.halves) drawHalf(ctx, half);
  for (const item of state.items) drawItem(ctx, item, clock);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
  drawTrail(ctx, trail, now);
  if (state.phase !== "ready") drawLives(ctx, state.lives);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (state.phase === "ready") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText("スパッと斬り", FIELD_WIDTH / 2, 120);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(
      touch ? "指でサッとなぞって野菜を切ろう" : "ドラッグでサッとなぞって野菜を切ろう",
      FIELD_WIDTH / 2,
      168,
    );
    ctx.fillText("落とす・爆弾を切ると × が1つ。3つで終わり", FIELD_WIDTH / 2, 190);
    ctx.fillText("一振りで3個以上切るとボーナス", FIELD_WIDTH / 2, 212);
    ctx.font = `800 16px ${FONT}`;
    ctx.fillStyle = "#fde047";
    ctx.fillText(touch ? "タップでスタート" : "クリックでスタート", FIELD_WIDTH / 2, 262);
  } else if (state.phase === "over") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText("おしまい", FIELD_WIDTH / 2, FIELD_HEIGHT / 2 - 14);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`${state.cuts} 個切った`, FIELD_WIDTH / 2, FIELD_HEIGHT / 2 + 16);
  }
}
