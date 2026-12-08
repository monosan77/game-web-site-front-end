// 道路わたりの描画（React 非依存）。座標は論理座標（1マス CELL px）で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  CAR_COLORS,
  CELL,
  COLORS,
  COLS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  HOP_TIME,
  VIEW_ROWS,
} from "@/app/play/[slug]/_games/roadCrossing/constants";
import type { Lane } from "@/app/play/[slug]/_games/roadCrossing/course";
import {
  isTrainWarning,
  laneAt,
  moverLefts,
  trainSpan,
  type CrossingState,
} from "@/app/play/[slug]/_games/roadCrossing/logic";

const FONT = "Inter, system-ui, sans-serif";

// 段の上の端の y（画面の下の端が state.camera 段）
export function rowTop(row: number, camera: number): number {
  return FIELD_HEIGHT - (row - camera + 1) * CELL;
}

export function colCenter(x: number): number {
  return (x + 0.5) * CELL;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGround(ctx: CanvasRenderingContext2D, lane: Lane | null, row: number, top: number, time: number) {
  if (!lane || lane.kind === "grass") {
    ctx.fillStyle = row % 2 === 0 ? COLORS.grass : COLORS.grassDark;
    ctx.fillRect(0, top, FIELD_WIDTH, CELL);
    return;
  }
  if (lane.kind === "road") {
    ctx.fillStyle = row % 2 === 0 ? COLORS.road : COLORS.roadDark;
    ctx.fillRect(0, top, FIELD_WIDTH, CELL);
    ctx.strokeStyle = COLORS.roadLine;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(0, top + 1);
    ctx.lineTo(FIELD_WIDTH, top + 1);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  if (lane.kind === "river") {
    ctx.fillStyle = row % 2 === 0 ? COLORS.river : COLORS.riverDark;
    ctx.fillRect(0, top, FIELD_WIDTH, CELL);
    // 流れる向きに動く波
    ctx.strokeStyle = COLORS.wave;
    ctx.lineWidth = 2;
    const shift = (((time * lane.speed * lane.dir * CELL * 0.5) % 60) + 60) % 60;
    for (let x = -60 + shift; x < FIELD_WIDTH + 60; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, top + CELL * 0.6);
      ctx.quadraticCurveTo(x + 8, top + CELL * 0.45, x + 16, top + CELL * 0.6);
      ctx.stroke();
    }
    return;
  }
  // 線路
  ctx.fillStyle = COLORS.rail;
  ctx.fillRect(0, top, FIELD_WIDTH, CELL);
  ctx.fillStyle = COLORS.railTie;
  for (let x = 4; x < FIELD_WIDTH; x += 14) ctx.fillRect(x, top + 6, 6, CELL - 12);
  ctx.fillStyle = COLORS.railSteel;
  ctx.fillRect(0, top + 11, FIELD_WIDTH, 3);
  ctx.fillRect(0, top + CELL - 14, FIELD_WIDTH, 3);
}

function drawTree(ctx: CanvasRenderingContext2D, col: number, top: number) {
  const cx = colCenter(col);
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(cx, top + CELL * 0.82, CELL * 0.34, CELL * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.trunk;
  ctx.fillRect(cx - 3, top + CELL * 0.55, 6, CELL * 0.3);
  ctx.fillStyle = COLORS.tree;
  ctx.beginPath();
  ctx.arc(cx, top + CELL * 0.38, CELL * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.treeLight;
  ctx.beginPath();
  ctx.arc(cx - CELL * 0.1, top + CELL * 0.28, CELL * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(ctx: CanvasRenderingContext2D, col: number, top: number, time: number) {
  const cx = colCenter(col);
  const cy = top + CELL / 2 + Math.sin(time * 4 + col) * 2;
  // くるくる回って見えるよう、横幅を変える
  const w = CELL * 0.22 * (0.55 + 0.45 * Math.abs(Math.cos(time * 3 + col)));
  ctx.fillStyle = COLORS.coin;
  ctx.strokeStyle = COLORS.coinEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, CELL * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawCar(ctx: CanvasRenderingContext2D, left: number, length: number, top: number, dir: 1 | -1, index: number) {
  const x = left * CELL + 3;
  const w = length * CELL - 6;
  const y = top + 7;
  const h = CELL - 14;
  ctx.fillStyle = COLORS.shadow;
  roundRect(ctx, x + 2, y + 4, w, h, 7);
  ctx.fill();
  ctx.fillStyle = CAR_COLORS[index % CAR_COLORS.length];
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  // 窓（進む向きの側）
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  const windowW = Math.min(12, w * 0.3);
  const windowX = dir === 1 ? x + w - windowW - 5 : x + 5;
  roundRect(ctx, windowX, y + 4, windowW, h - 8, 3);
  ctx.fill();
  // ライト
  ctx.fillStyle = "#fef08a";
  const lightX = dir === 1 ? x + w - 3 : x;
  ctx.fillRect(lightX, y + 3, 3, 4);
  ctx.fillRect(lightX, y + h - 7, 3, 4);
}

function drawLog(ctx: CanvasRenderingContext2D, left: number, length: number, top: number) {
  const x = left * CELL + 2;
  const w = length * CELL - 4;
  const y = top + 6;
  const h = CELL - 12;
  ctx.fillStyle = COLORS.log;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.logLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + h / 2, y + h * 0.35);
  ctx.lineTo(x + w - h / 2, y + h * 0.35);
  ctx.stroke();
  ctx.fillStyle = COLORS.logEnd;
  ctx.beginPath();
  ctx.ellipse(x + w - h * 0.3, y + h / 2, h * 0.22, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrain(ctx: CanvasRenderingContext2D, left: number, right: number, top: number) {
  const y = top + 3;
  const h = CELL - 6;
  ctx.fillStyle = COLORS.train;
  roundRect(ctx, left * CELL + 2, y, (right - left) * CELL - 4, h, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.trainWindow;
  for (let x = left * CELL + 12; x < right * CELL - 16; x += 26) {
    roundRect(ctx, x, y + 6, 14, h - 18, 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.fillRect(left * CELL + 2, y + h - 7, (right - left) * CELL - 4, 2);
}

function drawLamp(ctx: CanvasRenderingContext2D, top: number, on: boolean, time: number) {
  const lit = on && Math.floor(time * 6) % 2 === 0;
  for (const x of [8, FIELD_WIDTH - 8]) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - 1.5, top + 4, 3, CELL - 8);
    ctx.fillStyle = lit ? COLORS.lamp : COLORS.lampOff;
    ctx.beginPath();
    ctx.arc(x, top + 9, 5, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.3)";
      ctx.beginPath();
      ctx.arc(x, top + 9, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLaneObjects(
  ctx: CanvasRenderingContext2D,
  state: CrossingState,
  lane: Lane | null,
  row: number,
  top: number,
) {
  const time = state.time;
  if (!lane) {
    // スタートの後ろは森
    for (let col = 0; col < COLS; col++) drawTree(ctx, col, top);
    return;
  }
  if (lane.kind === "grass") {
    lane.trees.forEach((tree, col) => {
      if (tree) drawTree(ctx, col, top);
    });
    if (lane.coin !== null && !state.taken.has(`${row},${lane.coin}`)) drawCoin(ctx, lane.coin, top, time);
  } else if (lane.kind === "road") {
    if (lane.coin !== null && !state.taken.has(`${row},${lane.coin}`)) drawCoin(ctx, lane.coin, top, time);
    lane.cars.forEach((car, i) => {
      for (const left of moverLefts(car, lane.dir, lane.speed, time)) {
        if (left + car.length > -1 && left < COLS + 1) drawCar(ctx, left, car.length, top, lane.dir, row + i);
      }
    });
  } else if (lane.kind === "river") {
    for (const log of lane.logs) {
      for (const left of moverLefts(log, lane.dir, lane.speed, time)) {
        if (left + log.length > -1 && left < COLS + 1) drawLog(ctx, left, log.length, top);
      }
    }
  } else {
    drawLamp(ctx, top, isTrainWarning(lane, time), time);
    const span = trainSpan(lane, time);
    if (span) drawTrain(ctx, span.left + 0.5, span.right + 0.5, top);
  }
}

// キャラ（リス）。跳ねている間は弧を描いて動く
function playerPosition(state: CrossingState): { x: number; row: number; lift: number } {
  const hop = state.hop;
  if (!hop) return { x: state.x, row: state.row, lift: 0 };
  const t = Math.min(1, hop.time / HOP_TIME);
  return {
    x: hop.fromX + (hop.toX - hop.fromX) * t,
    row: hop.fromRow + (hop.toRow - hop.fromRow) * t,
    lift: Math.sin(t * Math.PI) * CELL * 0.35,
  };
}

function drawSquirrel(ctx: CanvasRenderingContext2D, state: CrossingState) {
  const { x, row, lift } = playerPosition(state);
  const cx = colCenter(x);
  const baseY = rowTop(row, state.camera) + CELL * 0.62;
  const cause = state.cause;
  if (cause === "water" || cause === "swept" || cause === "train") return;

  // 影
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(cx, baseY + CELL * 0.22, CELL * 0.26 * (1 - lift / CELL), CELL * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, baseY - lift);
  // 車にひかれたら、ぺしゃんこ
  if (cause === "car") ctx.scale(1.3, 0.35);
  const flip = state.facing === "left" ? -1 : 1;
  ctx.scale(flip, 1);
  const r = CELL * 0.3;

  // しっぽ（後ろで大きく巻く）
  ctx.fillStyle = COLORS.furDark;
  ctx.beginPath();
  ctx.ellipse(-r * 1.05, -r * 0.9, r * 0.62, r * 1.05, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.fur;
  ctx.beginPath();
  ctx.ellipse(-r * 0.95, -r * 0.95, r * 0.42, r * 0.85, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // からだ
  ctx.fillStyle = COLORS.fur;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.furLight;
  ctx.beginPath();
  ctx.ellipse(r * 0.25, r * 0.15, r * 0.45, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // 頭
  ctx.fillStyle = COLORS.fur;
  ctx.beginPath();
  ctx.arc(r * 0.35, -r * 0.95, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // 耳
  ctx.beginPath();
  ctx.moveTo(r * 0.05, -r * 1.35);
  ctx.lineTo(r * 0.1, -r * 1.85);
  ctx.lineTo(r * 0.4, -r * 1.45);
  ctx.closePath();
  ctx.fill();
  // ほっぺ・目・鼻
  ctx.fillStyle = COLORS.furLight;
  ctx.beginPath();
  ctx.ellipse(r * 0.65, -r * 0.75, r * 0.28, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.eye;
  ctx.beginPath();
  ctx.arc(r * 0.55, -r * 1.05, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.95, -r * 0.82, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHint(ctx: CanvasRenderingContext2D, state: CrossingState, touch: boolean) {
  if (state.phase !== "ready") return;
  const text = touch ? "タップで前へ ・ スワイプで左右・後ろへ" : "↑ で前へ ・ ← → ↓ で左右・後ろへ";
  const y = FIELD_HEIGHT - CELL * 1.4;
  ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
  roundRect(ctx, 24, y - 16, FIELD_WIDTH - 48, 32, 16);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, FIELD_WIDTH / 2, y);
}

// 左上: 進んだ段数
function drawDistance(ctx: CanvasRenderingContext2D, state: CrossingState) {
  ctx.font = `900 18px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = COLORS.textShadow;
  ctx.strokeText(`${state.maxRow} 段`, 10, 8);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${state.maxRow} 段`, 10, 8);
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: CrossingState,
  effects: CanvasEffects,
  touch: boolean,
) {
  ctx.save();
  ctx.scale(width / FIELD_WIDTH, width / FIELD_WIDTH);
  ctx.beginPath();
  ctx.rect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.clip();
  applyShake(ctx, effects);
  const first = Math.floor(state.camera) - 1;
  const last = Math.ceil(state.camera) + VIEW_ROWS;
  const lanes = new Map<number, Lane | null>();
  for (let row = first; row <= last; row++) lanes.set(row, row < 0 ? null : laneAt(state, row));
  for (let row = first; row <= last; row++)
    drawGround(ctx, lanes.get(row)!, row, rowTop(row, state.camera), state.time);
  // 奥（上）の段から描き、手前の物が奥の物に重なるようにする。キャラは今いる段（跳ねている間は行き先の段）で描く
  const playerRow = state.hop ? Math.max(state.hop.fromRow, state.hop.toRow) : state.row;
  for (let row = last; row >= first; row--) {
    drawLaneObjects(ctx, state, lanes.get(row)!, row, rowTop(row, state.camera));
    if (row === playerRow) drawSquirrel(ctx, state);
  }
  drawCanvasEffects(ctx, effects);
  drawDistance(ctx, state);
  drawHint(ctx, state, touch);
  ctx.restore();
}
