// ビリヤードの描画（React 非依存）。座標は台のプレイ面の左上が原点。描く前に枠（RAIL）の分ずらす
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  BALL_COLORS,
  BALL_RADIUS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FOOT_SPOT,
  GUIDE_LENGTH,
  RAIL,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "@/app/play/[slug]/_games/billiards/constants";
import { CUE, cueBall, predict, type Ball, type BilliardsState } from "@/app/play/[slug]/_games/billiards/logic";

const R = BALL_RADIUS;
const FONT = "system-ui, sans-serif";

// 狙い（ラジアン）と、パワーバーで引いている強さ（0〜1。引いていなければ 0）
export type AimView = { angle: number; power: number };

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTable(ctx: CanvasRenderingContext2D, state: BilliardsState) {
  // 木の枠
  const wood = ctx.createLinearGradient(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  wood.addColorStop(0, COLORS.railLight);
  wood.addColorStop(0.5, COLORS.rail);
  wood.addColorStop(1, COLORS.railDark);
  roundRect(ctx, -RAIL, -RAIL, FIELD_WIDTH, FIELD_HEIGHT, 18);
  ctx.fillStyle = wood;
  ctx.fill();
  // 枠の内側の縁（クッションのゴム）
  roundRect(ctx, -6, -6, TABLE_WIDTH + 12, TABLE_HEIGHT + 12, 4);
  ctx.fillStyle = COLORS.cushion;
  ctx.fill();
  // ラシャ（中央を少し明るく）
  const cloth = ctx.createRadialGradient(
    TABLE_WIDTH / 2,
    TABLE_HEIGHT / 2,
    40,
    TABLE_WIDTH / 2,
    TABLE_HEIGHT / 2,
    TABLE_HEIGHT * 0.65,
  );
  cloth.addColorStop(0, COLORS.clothLight);
  cloth.addColorStop(0.6, COLORS.cloth);
  cloth.addColorStop(1, COLORS.clothDark);
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // 枠の印（ダイヤモンド）
  ctx.fillStyle = COLORS.diamond;
  const diamond = (x: number, y: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x + 2.2, y);
    ctx.lineTo(x, y + 3);
    ctx.lineTo(x - 2.2, y);
    ctx.closePath();
    ctx.fill();
  };
  for (const k of [1, 2, 3]) {
    diamond((TABLE_WIDTH * k) / 4, -RAIL / 2 - 2);
    diamond((TABLE_WIDTH * k) / 4, TABLE_HEIGHT + RAIL / 2 + 2);
  }
  for (const k of [1, 2, 3, 5, 6, 7]) {
    diamond(-RAIL / 2 - 2, (TABLE_HEIGHT * k) / 8);
    diamond(TABLE_WIDTH + RAIL / 2 + 2, (TABLE_HEIGHT * k) / 8);
  }

  // フットスポット
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.arc(FOOT_SPOT.x, FOOT_SPOT.y, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // ポケットの口（ジョー）の縁
  ctx.strokeStyle = COLORS.cushion;
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  for (const segment of state.table.cushions) {
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();
  }
  // ポケットの穴
  for (const pocket of state.table.pockets) {
    const hole = ctx.createRadialGradient(pocket.x, pocket.y, 2, pocket.x, pocket.y, pocket.radius);
    hole.addColorStop(0, "#000000");
    hole.addColorStop(0.8, COLORS.pocket);
    hole.addColorStop(1, "#262626");
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(pocket.x, pocket.y, pocket.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
  const { x, y, id } = ball;
  // 影
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, R, R * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.clip();
  if (id === CUE) {
    ctx.fillStyle = COLORS.cue;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  } else {
    const color = BALL_COLORS[(id - 1) % 8];
    const stripe = id > 8;
    ctx.fillStyle = stripe ? "#f8fafc" : color;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    if (stripe) {
      ctx.fillStyle = color;
      ctx.fillRect(x - R, y - R * 0.55, R * 2, R * 1.1);
    }
    // 番号の白丸
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, R * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.font = `800 ${id >= 10 ? 7 : 8}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(id), x, y + 0.5);
  }
  // 丸みの陰と光沢
  const shade = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R * 1.05);
  shade.addColorStop(0, "rgba(255,255,255,0.55)");
  shade.addColorStop(0.35, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = shade;
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.restore();
}

function drawGuide(ctx: CanvasRenderingContext2D, state: BilliardsState, aim: AimView) {
  const cue = cueBall(state);
  const prediction = predict(state, aim.angle);
  ctx.save();
  ctx.lineCap = "round";
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = COLORS.guide;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cue.x, cue.y);
  ctx.lineTo(prediction.end.x, prediction.end.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // 当たる位置の手玉の輪郭（ゴーストボール）
  ctx.beginPath();
  ctx.arc(prediction.end.x, prediction.end.y, R, 0, Math.PI * 2);
  ctx.stroke();
  if (prediction.target && prediction.objectDir) {
    // 的玉の進む向き
    ctx.strokeStyle = COLORS.guide;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(prediction.target.x, prediction.target.y);
    ctx.lineTo(
      prediction.target.x + prediction.objectDir.x * GUIDE_LENGTH,
      prediction.target.y + prediction.objectDir.y * GUIDE_LENGTH,
    );
    ctx.stroke();
    // 手玉の分かれる向き
    if (prediction.cueDir) {
      ctx.strokeStyle = COLORS.guideFaint;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(prediction.end.x, prediction.end.y);
      ctx.lineTo(
        prediction.end.x + prediction.cueDir.x * GUIDE_LENGTH * 0.6,
        prediction.end.y + prediction.cueDir.y * GUIDE_LENGTH * 0.6,
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

// キュー（手玉の後ろに、引いた強さの分だけ下げて描く）
function drawCueStick(ctx: CanvasRenderingContext2D, state: BilliardsState, aim: AimView) {
  const cue = cueBall(state);
  const dx = Math.cos(aim.angle);
  const dy = Math.sin(aim.angle);
  const start = R + 4 + aim.power * 46;
  const length = 260;
  const tipX = cue.x - dx * start;
  const tipY = cue.y - dy * start;
  const buttX = cue.x - dx * (start + length);
  const buttY = cue.y - dy * (start + length);
  ctx.save();
  ctx.lineCap = "round";
  // 影
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(tipX + 3, tipY + 4);
  ctx.lineTo(buttX + 3, buttY + 4);
  ctx.stroke();
  // 本体（先は細く明るい木、手元は太く暗い木）
  const body = ctx.createLinearGradient(tipX, tipY, buttX, buttY);
  body.addColorStop(0, "#f3dfb3");
  body.addColorStop(0.6, "#d9a35b");
  body.addColorStop(0.62, "#3f1d0b");
  body.addColorStop(1, "#24110a");
  ctx.strokeStyle = body;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(buttX, buttY);
  ctx.stroke();
  // 先端（タップ）
  ctx.strokeStyle = "#60a5fa";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - dx * 3, tipY - dy * 3);
  ctx.stroke();
  ctx.restore();
}

// 横向き（台を90°回して、手前を左・ラックを右にする）のとき、台の座標を画面の座標にする
function toScreen(x: number, y: number) {
  return { x: FIELD_HEIGHT - (y + RAIL), y: x + RAIL };
}

// 演出を横向きの画面の座標に移したもの（文字が横倒しにならないよう、回さずに描くため）
function rotatedEffects(effects: CanvasEffects): CanvasEffects {
  return {
    ...effects,
    particles: effects.particles.map((p) => ({ ...p, ...toScreen(p.x, p.y) })),
    popups: effects.popups.map((p) => ({ ...p, ...toScreen(p.x, p.y) })),
    rings: effects.rings.map((r) => ({ ...r, ...toScreen(r.x, r.y) })),
  };
}

// 1コマ描く。width は Canvas の表示幅（px）。horizontal なら台を横向きに描く
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: BilliardsState,
  aim: AimView | null,
  effects: CanvasEffects,
  horizontal: boolean,
) {
  const scale = width / (horizontal ? FIELD_HEIGHT : FIELD_WIDTH);
  ctx.save();
  ctx.clearRect(0, 0, width, width * (horizontal ? FIELD_WIDTH / FIELD_HEIGHT : FIELD_HEIGHT / FIELD_WIDTH));
  ctx.scale(scale, scale);
  applyShake(ctx, effects);
  ctx.save();
  // 横向き: 画面の X = FIELD_HEIGHT − 台の縦、Y = 台の横
  if (horizontal) ctx.transform(0, 1, -1, 0, FIELD_HEIGHT, 0);
  ctx.translate(RAIL, RAIL);
  drawTable(ctx, state);
  const showAim = aim !== null && state.phase === "aim";
  if (showAim) drawGuide(ctx, state, aim);
  for (const ball of state.balls) {
    if (!ball.pocketed) drawBall(ctx, ball);
  }
  if (showAim) drawCueStick(ctx, state, aim);
  if (!horizontal) drawCanvasEffects(ctx, effects);
  ctx.restore();
  if (horizontal) drawCanvasEffects(ctx, rotatedEffects(effects));
  ctx.restore();
}
