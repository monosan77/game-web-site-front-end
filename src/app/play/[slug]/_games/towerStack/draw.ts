// タワー積みの描画（Canvas）。座標は FIELD_WIDTH × FIELD_HEIGHT の単位で描き、呼び出し側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import { BLOCK_HEIGHT, FIELD_HEIGHT, FIELD_WIDTH, GROUND } from "@/app/play/[slug]/_games/towerStack/constants";
import { floorY, floors, windStrength, type StackState } from "@/app/play/[slug]/_games/towerStack/logic";

const FONT = "system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif";

// 高さ（カメラの y）ごとの空の色（上・下。[色相, 彩度, 明度]）。昼 → 夕方 → 夜 → 宇宙。
// 色相は 360 をこえて書いてよい（青から夕焼けへ、緑ではなくピンクを通って変わるようにするため）。
// RGB で混ぜると、青とオレンジの間が灰色にくすむので HSL で混ぜる
type Hsl = [number, number, number];
const SKY: { at: number; top: Hsl; bottom: Hsl }[] = [
  { at: 0, top: [199, 92, 60], bottom: [199, 90, 92] },
  { at: 300, top: [230, 85, 70], bottom: [400, 95, 88] },
  { at: 600, top: [387, 95, 62], bottom: [390, 95, 82] },
  { at: 900, top: [330, 75, 42], bottom: [387, 95, 64] },
  { at: 1200, top: [250, 60, 28], bottom: [280, 65, 45] },
  { at: 1700, top: [230, 80, 6], bottom: [245, 55, 18] },
];

function mix(a: Hsl, b: Hsl, t: number): string {
  const [h, sat, l] = a.map((v, i) => v + (b[i] - v) * t);
  return `hsl(${Math.round(h) % 360} ${Math.round(sat)}% ${Math.round(l)}%)`;
}

function skyAt(camera: number): { top: string; bottom: string; night: number } {
  let i = 0;
  while (i < SKY.length - 2 && camera > SKY[i + 1].at) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (camera - a.at) / (b.at - a.at)));
  // 星の見え方（夜になるほど濃い）
  const night = Math.min(1, Math.max(0, (camera - 1000) / 500));
  return { top: mix(a.top, b.top, t), bottom: mix(a.bottom, b.bottom, t), night };
}

// 段ごとの色（少しずつ色相を回す）
export function blockColor(floor: number, lightness = 62): string {
  return `hsl(${(200 + floor * 11) % 360} 75% ${lightness}%)`;
}

// 星の位置（決まった並び）
const STARS = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 73.3) % FIELD_WIDTH,
  y: (i * 131.7) % FIELD_HEIGHT,
  size: i % 3 === 0 ? 1.6 : 1,
}));

function drawBlock(ctx: CanvasRenderingContext2D, x: number, top: number, width: number, floor: number) {
  ctx.fillStyle = blockColor(floor);
  ctx.fillRect(x, top, width, BLOCK_HEIGHT);
  // 上の明るい面と、下の影
  ctx.fillStyle = blockColor(floor, 76);
  ctx.fillRect(x, top, width, 4);
  ctx.fillStyle = "rgba(15, 23, 42, 0.18)";
  ctx.fillRect(x, top + BLOCK_HEIGHT - 3, width, 3);
}

// 画面の上端からの位置（y は地面から上向き、camera は画面の下端の y）
function screenTop(y: number, camera: number): number {
  return FIELD_HEIGHT - (y - camera) - BLOCK_HEIGHT;
}

export function drawFrame(ctx: CanvasRenderingContext2D, state: StackState, effects: CanvasEffects, touch: boolean) {
  const camera = state.camera;
  const sky = skyAt(camera);
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  if (sky.night > 0) {
    ctx.fillStyle = "#ffffff";
    for (const star of STARS) {
      ctx.globalAlpha = sky.night * (0.5 + (star.size - 1) * 0.6);
      // 星はカメラより少しゆっくり流れる
      const y = (star.y + camera * 0.2) % FIELD_HEIGHT;
      ctx.fillRect(star.x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  applyShake(ctx, effects);

  // 地面
  const groundTop = FIELD_HEIGHT - (GROUND - camera);
  if (groundTop < FIELD_HEIGHT) {
    ctx.fillStyle = "#65a30d";
    ctx.fillRect(0, groundTop, FIELD_WIDTH, FIELD_HEIGHT - groundTop);
    ctx.fillStyle = "#84cc16";
    ctx.fillRect(0, groundTop, FIELD_WIDTH, 5);
  }

  // 積んだブロック（画面に入るものだけ）
  state.blocks.forEach((block, floor) => {
    const top = screenTop(floorY(floor), camera);
    if (top > FIELD_HEIGHT || top < -BLOCK_HEIGHT) return;
    drawBlock(ctx, block.x, top, block.width, floor);
  });

  // 切れて落ちる部分
  for (const piece of state.pieces) {
    const top = screenTop(piece.y, camera);
    ctx.save();
    ctx.translate(piece.x + piece.width / 2, top + BLOCK_HEIGHT / 2);
    ctx.rotate(piece.angle);
    drawBlock(ctx, -piece.width / 2, -BLOCK_HEIGHT / 2, piece.width, piece.floor);
    ctx.restore();
  }

  // 動いているブロック
  if (state.phase !== "over") {
    const floor = state.blocks.length;
    const top = screenTop(floorY(floor), camera);
    drawBlock(ctx, state.moving.x, top, state.moving.width, floor);
  }

  drawCanvasEffects(ctx, effects);
  ctx.restore();

  // 段数
  const height = floors(state);
  const dark = sky.night > 0.3;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 40px ${FONT}`;
  ctx.fillStyle = dark ? "rgba(255,255,255,0.9)" : "rgba(15,23,42,0.75)";
  ctx.fillText(String(height), FIELD_WIDTH / 2, 40);
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText("段", FIELD_WIDTH / 2, 66);

  // 風の表示
  const wind = windStrength(state.blocks.length);
  if (wind > 0 && state.phase === "playing") {
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = dark ? "rgba(255,255,255,0.85)" : "rgba(15,23,42,0.7)";
    ctx.fillText(`風 ${"》".repeat(Math.min(3, 1 + Math.floor(wind / 0.14)))}`, 10, 20);
  }

  if (state.phase === "ready") {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(15,23,42,0.75)";
    ctx.beginPath();
    ctx.roundRect(FIELD_WIDTH / 2 - 110, 150, 220, 64, 14);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(touch ? "タップでスタート" : "クリック / スペースでスタート", FIELD_WIDTH / 2, 172);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText("動くブロックを、下の段にぴったり重ねよう", FIELD_WIDTH / 2, 196);
  }
}
