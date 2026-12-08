// ミニゴルフの描画（React 非依存）。座標は論理座標で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  AREA_THEMES,
  BALL_RADIUS,
  COLORS,
  CUP_RADIUS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  MAX_SHOT_SPEED,
  ROLL_DECEL,
  ROLL_DRAG,
  SPINNER_HALF_WIDTH,
  SPINNER_HUB_RADIUS,
  WARP_RADIUS,
} from "@/app/play/[slug]/_games/miniGolf/constants";
import type { Hole, Point, Slope, Zone } from "@/app/play/[slug]/_games/miniGolf/holes";
import { moverOffset, spinnerArms, type HoleState } from "@/app/play/[slug]/_games/miniGolf/logic";

const FONT = "Inter, system-ui, sans-serif";

// 引っぱっている向きと強さ（玉から見た打つ向き・0〜1）
export type Aim = { dx: number; dy: number; power: number } | null;

function pathPolygon(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath();
}

function drawField(ctx: CanvasRenderingContext2D, hole: Hole) {
  const theme = AREA_THEMES[hole.area];
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // 芝: コースの形で切り抜いて、しま模様
  ctx.save();
  ctx.beginPath();
  pathPolygon(ctx, hole.outline);
  ctx.clip();
  ctx.fillStyle = theme.field;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.fillStyle = theme.fieldStripe;
  for (let y = 0; y < FIELD_HEIGHT; y += 36) ctx.fillRect(0, y, FIELD_WIDTH, 18);
  ctx.restore();
}

// 坂: 色を少し変え、下っていく向きに流れる矢印
function drawSlope(ctx: CanvasRenderingContext2D, slope: Slope, time: number) {
  const { area } = slope;
  const length = Math.hypot(slope.dx, slope.dy) || 1;
  const ux = slope.dx / length;
  const uy = slope.dy / length;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.fillStyle = COLORS.slopeArea;
  ctx.fillRect(area.x, area.y, area.w, area.h);
  ctx.strokeStyle = COLORS.slope;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const spacing = 30;
  const shift = (time * 24) % spacing;
  // 向きに沿った位置（along）と、それに垂直な位置（across）で並べる
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2;
  const reach = Math.hypot(area.w, area.h) / 2 + spacing;
  for (let along = -reach; along <= reach; along += spacing) {
    for (let across = -reach; across <= reach; across += spacing) {
      const x = cx + ux * (along + shift) - uy * across;
      const y = cy + uy * (along + shift) + ux * across;
      ctx.beginPath();
      ctx.moveTo(x - ux * 5 - uy * 6, y - uy * 5 + ux * 6);
      ctx.lineTo(x + ux * 2, y + uy * 2);
      ctx.lineTo(x - ux * 5 + uy * 6, y - uy * 5 - ux * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function pathZone(ctx: CanvasRenderingContext2D, zone: Zone) {
  if (zone.round) ctx.ellipse(zone.x + zone.w / 2, zone.y + zone.h / 2, zone.w / 2, zone.h / 2, 0, 0, Math.PI * 2);
  else ctx.rect(zone.x, zone.y, zone.w, zone.h);
}

// 氷: 明るい水色に、斜めの光の筋
function drawIce(ctx: CanvasRenderingContext2D, zones: Zone[]) {
  for (const zone of zones) {
    ctx.save();
    ctx.beginPath();
    pathZone(ctx, zone);
    ctx.clip();
    ctx.fillStyle = COLORS.ice;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.strokeStyle = COLORS.iceShine;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let k = -zone.h; k < zone.w; k += 46) {
      ctx.beginPath();
      ctx.moveTo(zone.x + k + 10, zone.y + zone.h * 0.15 + 30);
      ctx.lineTo(zone.x + k + 30, zone.y + zone.h * 0.15 + 10);
      ctx.moveTo(zone.x + k + 18, zone.y + zone.h * 0.15 + 34);
      ctx.lineTo(zone.x + k + 28, zone.y + zone.h * 0.15 + 24);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// 砂: 薄い黄土色に、点々
function drawSand(ctx: CanvasRenderingContext2D, zones: Zone[]) {
  for (const zone of zones) {
    ctx.save();
    ctx.beginPath();
    pathZone(ctx, zone);
    ctx.clip();
    ctx.fillStyle = COLORS.sand;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.fillStyle = COLORS.sandDot;
    for (let y = zone.y + 4; y < zone.y + zone.h; y += 9) {
      for (let x = zone.x + ((y * 7) % 11); x < zone.x + zone.w; x += 13) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();
  }
}

// 水: 青に、ゆれる波
function drawWater(ctx: CanvasRenderingContext2D, zones: Zone[], time: number) {
  for (const zone of zones) {
    ctx.save();
    ctx.beginPath();
    pathZone(ctx, zone);
    ctx.fillStyle = COLORS.water;
    ctx.fill();
    ctx.strokeStyle = COLORS.waterEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();
    ctx.strokeStyle = COLORS.waterWave;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    for (let y = zone.y + 10; y < zone.y + zone.h - 4; y += 14) {
      for (let x = zone.x + 6 + ((y * 5) % 17); x < zone.x + zone.w - 6; x += 30) {
        const sway = Math.sin(time * 2 + x * 0.1 + y * 0.2) * 3;
        ctx.beginPath();
        ctx.moveTo(x + sway, y);
        ctx.quadraticCurveTo(x + 5 + sway, y - 3, x + 10 + sway, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// ワープ: 入口はうずまき、出口は輪
function drawWarps(ctx: CanvasRenderingContext2D, hole: Hole, time: number) {
  (hole.warps ?? []).forEach((warp, index) => {
    const { from, to } = warp;
    const color = COLORS.warps[index % COLORS.warps.length];
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, WARP_RADIUS + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(time * 3);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, WARP_RADIUS - 1, k * 2.09, k * 2.09 + 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, WARP_RADIUS - 5, k * 2.09 + 1, k * 2.09 + 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.6 + Math.sin(time * 4) * 0.3;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(to.x, to.y, WARP_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
}

// 動くブロック（しま模様）
function drawMovers(ctx: CanvasRenderingContext2D, state: HoleState) {
  for (const mover of state.hole.movers ?? []) {
    const offset = moverOffset(mover, state.time);
    const block = mover.block.map((p) => ({ x: p.x + offset.x, y: p.y + offset.y }));
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = COLORS.mover;
    ctx.beginPath();
    pathPolygon(ctx, block);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    pathPolygon(ctx, block);
    ctx.clip();
    ctx.strokeStyle = COLORS.moverStripe;
    ctx.lineWidth = 4;
    const xs = block.map((p) => p.x);
    const ys = block.map((p) => p.y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const height = Math.max(...ys) - top;
    for (let x = left - height; x < Math.max(...xs); x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, top + height);
      ctx.lineTo(x + height, top);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#fffbeb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    pathPolygon(ctx, block);
    ctx.stroke();
  }
}

function drawSpinners(ctx: CanvasRenderingContext2D, state: HoleState) {
  for (const spinner of state.hole.spinners ?? []) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = COLORS.spinner;
    ctx.lineWidth = SPINNER_HALF_WIDTH * 2;
    ctx.beginPath();
    for (const arm of spinnerArms(spinner, state.time)) {
      ctx.moveTo(arm.x1, arm.y1);
      ctx.lineTo(arm.x2, arm.y2);
    }
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.spinnerHub;
    ctx.strokeStyle = COLORS.spinner;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spinner.x, spinner.y, SPINNER_HUB_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawBumpers(ctx: CanvasRenderingContext2D, hole: Hole) {
  for (const bumper of hole.bumpers ?? []) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = COLORS.bumper;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = COLORS.bumperRing;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.bumperRing;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx: CanvasRenderingContext2D, hole: Hole) {
  const theme = AREA_THEMES[hole.area];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // ブロック
  for (const block of hole.blocks ?? []) {
    ctx.save();
    ctx.shadowColor = theme.wallShadow;
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = theme.block;
    ctx.beginPath();
    pathPolygon(ctx, block);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = theme.wall;
    ctx.lineWidth = 3;
    ctx.beginPath();
    pathPolygon(ctx, block);
    ctx.stroke();
  }
  // ふちと細い壁
  ctx.save();
  ctx.shadowColor = theme.wallShadow;
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.strokeStyle = theme.wall;
  ctx.lineWidth = 5;
  ctx.beginPath();
  pathPolygon(ctx, hole.outline);
  for (const [x1, y1, x2, y2] of hole.walls ?? []) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawTee(ctx: CanvasRenderingContext2D, hole: Hole) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.beginPath();
  ctx.arc(hole.tee.x, hole.tee.y, BALL_RADIUS + 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCup(ctx: CanvasRenderingContext2D, state: HoleState, time: number) {
  const { cup } = state.hole;
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.beginPath();
  ctx.arc(cup.x, cup.y + 1, CUP_RADIUS + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cup;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, CUP_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // 旗。玉が近づいたら薄くして、カップのまわりを見やすくする
  const near = Math.hypot(state.ball.x - cup.x, state.ball.y - cup.y) < 40;
  ctx.save();
  ctx.globalAlpha = near ? 0.35 : 1;
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cup.x, cup.y);
  ctx.lineTo(cup.x, cup.y - 34);
  ctx.stroke();
  const wave = Math.sin(time * 4) * 2;
  ctx.fillStyle = COLORS.flag;
  ctx.beginPath();
  ctx.moveTo(cup.x, cup.y - 34);
  ctx.lineTo(cup.x + 18, cup.y - 29 + wave);
  ctx.lineTo(cup.x, cup.y - 23);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, state: HoleState) {
  const { x, y } = state.ball;
  const r = BALL_RADIUS * (1 - state.sinkProgress * 0.6);
  if (state.sinkProgress >= 1) return;
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.beginPath();
  ctx.arc(x + 1.5, y + 2, r, 0, Math.PI * 2);
  ctx.fill();
  const gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// 打つ向きの矢印。長さは止まるまでに転がる距離の目安（壁は考えない）
function rollDistance(power: number) {
  // 速さ v から、減速 (ROLL_DECEL + ROLL_DRAG v) で止まるまでの距離
  const v = power * MAX_SHOT_SPEED;
  return v / ROLL_DRAG - (ROLL_DECEL / (ROLL_DRAG * ROLL_DRAG)) * Math.log(1 + (ROLL_DRAG * v) / ROLL_DECEL);
}

function drawAim(ctx: CanvasRenderingContext2D, state: HoleState, aim: Aim) {
  if (!aim || state.phase !== "aim") return;
  const { x, y } = state.ball;
  // 長すぎると台からはみ出すので、見せる長さは縮める（強さは色と太さでも見せる）
  const length = 18 + Math.min(rollDistance(aim.power), 700) * 0.22;
  const ex = x + aim.dx * length;
  const ey = y + aim.dy * length;
  const color = aim.power > 0.85 ? "#f97316" : aim.power > 0.5 ? COLORS.aim : COLORS.aimWeak;
  ctx.save();
  // 明るい床（氷）の上でも見えるよう、矢印の下に薄い影の線を引く
  ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
  ctx.lineWidth = 4 + aim.power * 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + aim.dx * (BALL_RADIUS + 3), y + aim.dy * (BALL_RADIUS + 3));
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2 + aim.power * 2;
  ctx.lineCap = "round";
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x + aim.dx * (BALL_RADIUS + 3), y + aim.dy * (BALL_RADIUS + 3));
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  // 矢じり
  const size = 7 + aim.power * 3;
  ctx.beginPath();
  ctx.moveTo(ex + aim.dx * size, ey + aim.dy * size);
  ctx.lineTo(ex - aim.dy * size * 0.6, ey + aim.dx * size * 0.6);
  ctx.lineTo(ex + aim.dy * size * 0.6, ey - aim.dx * size * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // 強さの数字
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = 3;
  const label = `${Math.round(aim.power * 100)}%`;
  ctx.strokeText(label, x - aim.dx * 22, y - aim.dy * 22 + 4);
  ctx.fillText(label, x - aim.dx * 22, y - aim.dy * 22 + 4);
}

// 初めて出てくる仕掛けの説明（打つ前だけ、台の上の端に出す）
function drawTip(ctx: CanvasRenderingContext2D, state: HoleState, aim: Aim) {
  const tip = state.hole.tip;
  if (!tip || aim || state.phase !== "aim" || state.strokes > 0) return;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = "center";
  const width = ctx.measureText(tip).width + 20;
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.beginPath();
  ctx.roundRect(FIELD_WIDTH / 2 - width / 2, 8, width, 22, 11);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(tip, FIELD_WIDTH / 2, 23);
}

// 打つ前の案内
function drawHint(ctx: CanvasRenderingContext2D, state: HoleState, aim: Aim, showHint: boolean) {
  if (!showHint || aim || state.phase !== "aim" || state.strokes > 0) return;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
  ctx.lineWidth = 3;
  const y = state.ball.y > FIELD_HEIGHT / 2 ? state.ball.y + 26 : state.ball.y - 20;
  ctx.strokeText("引っぱって離すと打つ", state.ball.x, Math.min(FIELD_HEIGHT - 8, y));
  ctx.fillText("引っぱって離すと打つ", state.ball.x, Math.min(FIELD_HEIGHT - 8, y));
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: HoleState,
  aim: Aim,
  effects: CanvasEffects,
  time: number,
  showHint: boolean,
) {
  ctx.save();
  ctx.scale(width / FIELD_WIDTH, width / FIELD_WIDTH);
  applyShake(ctx, effects);
  const { hole } = state;
  drawField(ctx, hole);
  // 床の仕掛けは、コースの形で切り抜く
  ctx.save();
  ctx.beginPath();
  pathPolygon(ctx, hole.outline);
  ctx.clip();
  drawIce(ctx, hole.ice ?? []);
  drawSand(ctx, hole.sand ?? []);
  drawWater(ctx, hole.water ?? [], time);
  ctx.restore();
  for (const slope of hole.slopes ?? []) drawSlope(ctx, slope, time);
  drawTee(ctx, hole);
  drawWarps(ctx, hole, time);
  drawWalls(ctx, hole);
  drawMovers(ctx, state);
  drawSpinners(ctx, state);
  drawBumpers(ctx, hole);
  drawCup(ctx, state, time);
  drawBall(ctx, state);
  drawAim(ctx, state, aim);
  drawHint(ctx, state, aim, showHint);
  drawTip(ctx, state, aim);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
