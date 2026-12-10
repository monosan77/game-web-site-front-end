// タワー積みの描画（Canvas）。1段を高層ビルの1フロアとして描く。
// 座標は FIELD_WIDTH × FIELD_HEIGHT の単位で描き、呼び出し側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import { BLOCK_HEIGHT, FIELD_HEIGHT, FIELD_WIDTH, GROUND } from "@/app/play/[slug]/_games/towerStack/constants";
import { floorY, floors, windStrength, type StackState } from "@/app/play/[slug]/_games/towerStack/logic";

const FONT = "system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif";

// ビルの奥行き（右上に見える側面・屋上の幅）
const DEPTH = 7;
// 窓の幅と間隔
const WINDOW_WIDTH = 7;
const WINDOW_GAP = 5;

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

function mixHsl(a: Hsl, b: Hsl, t: number): string {
  const [h, sat, l] = a.map((v, i) => v + (b[i] - v) * t);
  return `hsl(${Math.round(h) % 360} ${Math.round(sat)}% ${Math.round(l)}%)`;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

// 空の色と、夕暮れ（窓に明かりがつく）・夜（星が出る）の濃さ
function skyAt(camera: number) {
  let i = 0;
  while (i < SKY.length - 2 && camera > SKY[i + 1].at) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = clamp01((camera - a.at) / (b.at - a.at));
  return {
    top: mixHsl(a.top, b.top, t),
    bottom: mixHsl(a.bottom, b.bottom, t),
    dusk: clamp01((camera - 650) / 450),
    night: clamp01((camera - 1000) / 500),
  };
}

// ビルの外壁。8段ごとに変わる（コンクリート → レンガ → ガラス → 白 → 紺のガラス）
type Material = { face: string; side: string; roof: string; window: string; frame: string };
const MATERIALS: Material[] = [
  { face: "#e7e1d8", side: "#b9ae9f", roof: "#f5f1ea", window: "#8fb8de", frame: "#9c8f7e" },
  { face: "#b8574a", side: "#8a3b31", roof: "#d27a6c", window: "#9cc3e4", frame: "#7a2f26" },
  { face: "#2f8f8a", side: "#1f6763", roof: "#57b3ad", window: "#b5ecf0", frame: "#1d5c58" },
  { face: "#f4f6f8", side: "#c3ccd6", roof: "#ffffff", window: "#7fa7d4", frame: "#aab4c0" },
  { face: "#33507f", side: "#22385c", roof: "#5a78a8", window: "#a9c8ee", frame: "#1d2f4f" },
];
const FLOORS_PER_MATERIAL = 8;

export function materialOf(floor: number): Material {
  return MATERIALS[Math.floor(Math.max(0, floor - 1) / FLOORS_PER_MATERIAL) % MATERIALS.length];
}

// 窓ごとに決まった乱数（0〜1）。夜に明かりがつく窓を決める
function hash(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// 画面の上端からの位置（y は地面から上向き、camera は画面の下端の y）
function screenTop(y: number, camera: number): number {
  return FIELD_HEIGHT - (y - camera) - BLOCK_HEIGHT;
}

// ビルの1フロア（正面・右の側面・屋上）。dusk は窓に明かりがつく濃さ
function drawFloor(ctx: CanvasRenderingContext2D, x: number, top: number, width: number, floor: number, dusk: number) {
  const m = materialOf(floor);
  const h = BLOCK_HEIGHT;
  // 屋上
  ctx.fillStyle = m.roof;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x + DEPTH, top - DEPTH);
  ctx.lineTo(x + width + DEPTH, top - DEPTH);
  ctx.lineTo(x + width, top);
  ctx.closePath();
  ctx.fill();
  // 右の側面
  ctx.fillStyle = m.side;
  ctx.beginPath();
  ctx.moveTo(x + width, top);
  ctx.lineTo(x + width + DEPTH, top - DEPTH);
  ctx.lineTo(x + width + DEPTH, top + h - DEPTH);
  ctx.lineTo(x + width, top + h);
  ctx.closePath();
  ctx.fill();
  // 正面
  ctx.fillStyle = m.face;
  ctx.fillRect(x, top, width, h);
  // フロアの境目
  ctx.fillStyle = m.frame;
  ctx.fillRect(x, top + h - 2.5, width, 2.5);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x, top, width, 1);
  ctx.globalAlpha = 1;

  // 夜は外壁を暗くする（窓より先に塗り、明かりは暗くしない）
  if (dusk > 0) {
    ctx.fillStyle = `rgba(15, 23, 42, ${dusk * 0.35})`;
    ctx.fillRect(x, top, width, h);
    ctx.beginPath();
    ctx.moveTo(x + width, top);
    ctx.lineTo(x + width + DEPTH, top - DEPTH);
    ctx.lineTo(x + width + DEPTH, top + h - DEPTH);
    ctx.lineTo(x + width, top + h);
    ctx.closePath();
    ctx.fill();
  }
  // 窓（正面の幅に入るだけ並べ、左右の余白をそろえる）
  const count = Math.floor((width - WINDOW_GAP) / (WINDOW_WIDTH + WINDOW_GAP));
  if (count > 0) {
    const used = count * WINDOW_WIDTH + (count - 1) * WINDOW_GAP;
    const start = x + (width - used) / 2;
    const wy = top + 5;
    const wh = h - 11;
    for (let i = 0; i < count; i++) {
      const wx = start + i * (WINDOW_WIDTH + WINDOW_GAP);
      ctx.fillStyle = m.window;
      ctx.fillRect(wx, wy, WINDOW_WIDTH, wh);
      // 夕暮れから、窓に明かりがつく（つかない窓もある）
      const lit = hash(floor, i) < 0.68;
      if (dusk > 0) {
        ctx.globalAlpha = dusk * (lit ? 1 : 0.6);
        ctx.fillStyle = lit ? "#fcd34d" : "#1e293b";
        ctx.fillRect(wx, wy, WINDOW_WIDTH, wh);
        ctx.globalAlpha = 1;
      }
      // 窓の映り込み
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(wx, wy, 2, wh);
    }
  }
}

// 1階（土台）: 入口のガラスのドアとひさし
function drawLobby(ctx: CanvasRenderingContext2D, x: number, top: number, width: number, dusk: number) {
  drawFloor(ctx, x, top, width, 1, 0);
  const center = x + width / 2;
  ctx.fillStyle = "#475569";
  ctx.fillRect(x - 2, top, width + 4, 4);
  ctx.fillStyle = dusk > 0.3 ? "#fde68a" : "#bfdbfe";
  ctx.fillRect(center - 14, top + 6, 28, BLOCK_HEIGHT - 6);
  ctx.fillStyle = "#334155";
  ctx.fillRect(center - 0.75, top + 6, 1.5, BLOCK_HEIGHT - 6);
  ctx.fillRect(center - 15, top + 5, 30, 1.5);
}

// 遠くのビル群（決まった並び）
const SKYLINE = Array.from({ length: 16 }, (_, i) => ({
  x: i * 21 - 6,
  width: 16 + (i % 3) * 4,
  height: 50 + hash(i, 3) * 90,
}));

function drawSkyline(ctx: CanvasRenderingContext2D, camera: number, dusk: number) {
  // 地面より少しゆっくり流れる（遠くにあるように見せる）
  const base = FIELD_HEIGHT - (GROUND - camera * 0.55) + 2;
  if (base - 140 > FIELD_HEIGHT) return;
  for (const b of SKYLINE) {
    const top = base - b.height;
    ctx.fillStyle = `rgba(51, 65, 85, ${0.28 + dusk * 0.4})`;
    ctx.fillRect(b.x, top, b.width, b.height);
    if (dusk > 0) {
      ctx.fillStyle = `rgba(253, 230, 138, ${dusk * 0.8})`;
      for (let row = 0; row < b.height / 8 - 1; row++) {
        for (let col = 0; col < 2; col++) {
          if (hash(b.x + col, row) < 0.45) ctx.fillRect(b.x + 3 + col * (b.width / 2), top + 4 + row * 8, 2, 2.5);
        }
      }
    }
  }
}

// 地面: 歩道・道路・木・街灯
function drawGround(ctx: CanvasRenderingContext2D, camera: number, dusk: number) {
  const top = FIELD_HEIGHT - (GROUND - camera);
  if (top > FIELD_HEIGHT) return;
  // 歩道
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, top, FIELD_WIDTH, 12);
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, top + 12, FIELD_WIDTH, 2);
  // 道路と白線
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, top + 14, FIELD_WIDTH, FIELD_HEIGHT - top);
  ctx.fillStyle = "#f8fafc";
  for (let x = 6; x < FIELD_WIDTH; x += 30) ctx.fillRect(x, top + 30, 16, 2.5);
  // 木と街灯（ビルの左右）
  for (const x of [22, 58, FIELD_WIDTH - 58, FIELD_WIDTH - 22]) {
    ctx.fillStyle = "#7c4a1e";
    ctx.fillRect(x - 1.5, top - 12, 3, 13);
    ctx.fillStyle = "#4d9a3a";
    ctx.beginPath();
    ctx.arc(x, top - 16, 9, 0, Math.PI * 2);
    ctx.arc(x - 6, top - 11, 6, 0, Math.PI * 2);
    ctx.arc(x + 6, top - 11, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(x - 3, top - 19, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const x of [40, FIELD_WIDTH - 40]) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - 1, top - 30, 2, 31);
    ctx.fillRect(x - 1, top - 30, 7, 2);
    ctx.fillStyle = dusk > 0.2 ? "#fde68a" : "#e2e8f0";
    ctx.fillRect(x + 4, top - 28, 4, 3);
  }
}

// 雲（世界の高さに決まった並び。左右にゆっくり流れる）
const CLOUDS = Array.from({ length: 14 }, (_, i) => ({
  y: 260 + i * 85,
  x: hash(i, 7) * FIELD_WIDTH,
  speed: 4 + hash(i, 9) * 8,
  scale: 0.7 + hash(i, 11) * 0.6,
}));

function drawClouds(ctx: CanvasRenderingContext2D, camera: number, clock: number, night: number) {
  ctx.fillStyle = `rgba(255, 255, 255, ${0.85 - night * 0.6})`;
  for (const cloud of CLOUDS) {
    const y = FIELD_HEIGHT - (cloud.y - camera * 0.85);
    if (y < -30 || y > FIELD_HEIGHT + 30) continue;
    const span = FIELD_WIDTH + 80;
    const x = ((((cloud.x + clock * cloud.speed) % span) + span) % span) - 40;
    const s = cloud.scale;
    // 円と四角を1つの形として塗る（別々に塗ると、重なったところだけ濃くなる）
    ctx.beginPath();
    ctx.moveTo(x + 10 * s, y);
    ctx.arc(x, y, 10 * s, 0, Math.PI * 2);
    ctx.moveTo(x + 25 * s, y - 5 * s);
    ctx.arc(x + 12 * s, y - 5 * s, 13 * s, 0, Math.PI * 2);
    ctx.moveTo(x + 36 * s, y);
    ctx.arc(x + 26 * s, y, 10 * s, 0, Math.PI * 2);
    ctx.rect(x, y, 26 * s, 10 * s);
    ctx.fill("nonzero");
  }
}

// 鳥（低い空）と飛行機（夕方の空）
function drawFlyers(ctx: CanvasRenderingContext2D, camera: number, clock: number) {
  ctx.strokeStyle = "rgba(30, 41, 59, 0.75)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const y = FIELD_HEIGHT - (200 + i * 60 - camera * 0.9);
    if (y < -10 || y > FIELD_HEIGHT + 10) continue;
    const x = ((clock * (18 + i * 4) + i * 90) % (FIELD_WIDTH + 40)) - 20;
    const flap = Math.sin(clock * 9 + i) * 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - flap);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 5, y - flap);
    ctx.stroke();
  }
  // 飛行機は 14 秒ごとに右から左へ横切る
  const planeY = FIELD_HEIGHT - (820 - camera * 0.9);
  if (planeY > -20 && planeY < FIELD_HEIGHT + 20) {
    const x = FIELD_WIDTH + 30 - ((clock * 40) % 560);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(x + 12, planeY - 0.75, 60, 1.5);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(x, planeY, 10, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 1, planeY);
    ctx.lineTo(x + 4, planeY + 6);
    ctx.lineTo(x + 6, planeY);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 7, planeY);
    ctx.lineTo(x + 10, planeY - 5);
    ctx.lineTo(x + 10, planeY);
    ctx.fill();
  }
}

// 星・月・人工衛星（夜から宇宙）
const STARS = Array.from({ length: 50 }, (_, i) => ({
  x: (i * 73.3) % FIELD_WIDTH,
  y: (i * 131.7) % FIELD_HEIGHT,
  size: i % 4 === 0 ? 1.7 : 1,
}));

function drawSpace(ctx: CanvasRenderingContext2D, camera: number, clock: number, night: number) {
  if (night <= 0) return;
  ctx.fillStyle = "#ffffff";
  for (const star of STARS) {
    const twinkle = 0.75 + 0.25 * Math.sin(clock * 2 + star.x);
    ctx.globalAlpha = night * twinkle * (star.size > 1 ? 1 : 0.6);
    const y = (star.y + camera * 0.2) % FIELD_HEIGHT;
    ctx.fillRect(star.x, y, star.size, star.size);
  }
  // 月
  ctx.globalAlpha = night;
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath();
  ctx.arc(FIELD_WIDTH - 52, 92, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(202, 196, 150, 0.7)";
  ctx.beginPath();
  ctx.arc(FIELD_WIDTH - 58, 88, 4, 0, Math.PI * 2);
  ctx.arc(FIELD_WIDTH - 46, 98, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // 人工衛星（宇宙まで来たら）
  const space = clamp01((camera - 1700) / 300);
  if (space > 0) {
    ctx.globalAlpha = space;
    const x = ((clock * 14) % (FIELD_WIDTH + 60)) - 30;
    const y = 150 + Math.sin(clock * 0.5) * 10;
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(x - 13, y - 3, 9, 6);
    ctx.fillRect(x + 4, y - 3, 9, 6);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.globalAlpha = 1;
  }
}

// クレーンのワイヤーとフック（動いているブロックを吊っている）
function drawCrane(ctx: CanvasRenderingContext2D, centerX: number, top: number) {
  const hookY = top - DEPTH - 6;
  ctx.strokeStyle = "rgba(30, 41, 59, 0.85)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(centerX - 14, top - DEPTH);
  ctx.lineTo(centerX, hookY);
  ctx.lineTo(centerX + 14, top - DEPTH);
  ctx.moveTo(centerX, hookY);
  ctx.lineTo(centerX, 0);
  ctx.stroke();
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(centerX - 4, hookY - 5, 8, 5);
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  state: StackState,
  effects: CanvasEffects,
  touch: boolean,
  clock: number,
) {
  const camera = state.camera;
  const sky = skyAt(camera);
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  drawSpace(ctx, camera, clock, sky.night);
  drawClouds(ctx, camera, clock, sky.night);
  drawFlyers(ctx, camera, clock);
  drawSkyline(ctx, camera, sky.dusk);

  ctx.save();
  applyShake(ctx, effects);
  drawGround(ctx, camera, sky.dusk);

  // 置いたばかりの段は、少し沈んで戻る
  const sinceDrop = state.lastDrop ? state.time - state.lastDrop.time : Infinity;
  const bounce = sinceDrop < 0.2 ? Math.sin((sinceDrop / 0.2) * Math.PI) * 2.5 : 0;
  const topFloor = state.blocks.length - 1;

  // 積んだフロア（画面に入るものだけ）
  state.blocks.forEach((block, floor) => {
    const top = screenTop(floorY(floor), camera) + (floor === topFloor ? bounce : 0);
    if (top > FIELD_HEIGHT || top < -BLOCK_HEIGHT - DEPTH) return;
    if (floor === 0) drawLobby(ctx, block.x, top, block.width, sky.dusk);
    else drawFloor(ctx, block.x, top, block.width, floor, sky.dusk);
  });

  // PERFECT のとき、置いた段が光る
  if (state.lastDrop?.perfect && sinceDrop < 0.4) {
    const block = state.blocks[topFloor];
    const top = screenTop(floorY(topFloor), camera) + bounce;
    ctx.globalAlpha = 1 - sinceDrop / 0.4;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(block.x - 1, top - 1, block.width + 2, BLOCK_HEIGHT + 2);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(block.x, top, block.width, BLOCK_HEIGHT);
    ctx.globalAlpha = 1;
  }

  // 切れて落ちる部分
  for (const piece of state.pieces) {
    const top = screenTop(piece.y, camera);
    ctx.save();
    ctx.translate(piece.x + piece.width / 2, top + BLOCK_HEIGHT / 2);
    ctx.rotate(piece.angle);
    drawFloor(ctx, -piece.width / 2, -BLOCK_HEIGHT / 2, piece.width, piece.floor, sky.dusk);
    ctx.restore();
  }

  // クレーンで吊っているフロア
  if (state.phase !== "over") {
    const floor = state.blocks.length;
    const top = screenTop(floorY(floor), camera);
    drawCrane(ctx, state.moving.x + state.moving.width / 2, top);
    drawFloor(ctx, state.moving.x, top, state.moving.width, floor, sky.dusk);
  }

  drawCanvasEffects(ctx, effects);
  ctx.restore();

  // 階数（何フロア建てたか）
  const height = floors(state);
  const dark = sky.dusk > 0.5;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 38px ${FONT}`;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = dark ? "rgba(15,23,42,0.5)" : "rgba(255,255,255,0.6)";
  ctx.strokeText(String(height), FIELD_WIDTH / 2, 40);
  ctx.fillStyle = dark ? "#ffffff" : "#1e293b";
  ctx.fillText(String(height), FIELD_WIDTH / 2, 40);
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText("段", FIELD_WIDTH / 2, 65);

  // 風の表示
  const wind = windStrength(state.blocks.length);
  if (wind > 0 && state.phase === "playing") {
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = dark ? "rgba(255,255,255,0.9)" : "rgba(15,23,42,0.75)";
    ctx.fillText(`風 ${"》".repeat(Math.min(3, 1 + Math.floor(wind / 0.14)))}`, 10, 20);
  }

  if (state.phase === "ready") {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(15,23,42,0.75)";
    ctx.beginPath();
    ctx.roundRect(FIELD_WIDTH / 2 - 130, 120, 260, 64, 14);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(touch ? "タップでスタート" : "クリック / スペースでスタート", FIELD_WIDTH / 2, 142);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText("吊られたフロアを、下の階にぴったり重ねよう", FIELD_WIDTH / 2, 166);
  }
}
