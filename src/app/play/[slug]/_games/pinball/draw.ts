// ピンボールの描画（React 非依存）。座標は論理座標で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import type { Segment } from "@/app/play/[slug]/_games/circlePhysics";
import {
  BALL_SAVE_SECONDS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FLIPPER_THICKNESS,
  PLUNGER_CHARGE_TIME,
} from "@/app/play/[slug]/_games/pinball/constants";
import { ballSaveActive, flipperSegment, type PinballState } from "@/app/play/[slug]/_games/pinball/logic";
import {
  BUMPERS,
  LANE_LEFT,
  LANE_RADIUS,
  LANES,
  PLUNGER_X,
  PLUNGER_Y,
  SLINGS,
  TARGETS,
  WALLS,
} from "@/app/play/[slug]/_games/pinball/table";

const FONT = "Inter, system-ui, sans-serif";

function strokeSegments(ctx: CanvasRenderingContext2D, segments: Segment[], color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const s of segments) {
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
  }
  ctx.stroke();
}

// 光る線（ぼかした太い線の上に細い線）
function neon(ctx: CanvasRenderingContext2D, segments: Segment[], color: string, width: number) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  strokeSegments(ctx, segments, color, width);
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, COLORS.backgroundGlow);
  gradient.addColorStop(1, COLORS.background);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // 星
  ctx.fillStyle = "rgba(224, 231, 255, 0.35)";
  for (let i = 0; i < 28; i++) {
    const x = (i * 97) % LANE_LEFT;
    const y = (i * 61 + 23) % 300;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
}

function drawLanes(ctx: CanvasRenderingContext2D, state: PinballState) {
  LANES.forEach((lane, index) => {
    const lit = state.lanes[index];
    ctx.save();
    if (lit) {
      ctx.shadowColor = COLORS.laneLit;
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = lit ? COLORS.laneLit : COLORS.lane;
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, LANE_RADIUS * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBumpers(ctx: CanvasRenderingContext2D, state: PinballState) {
  BUMPERS.forEach((bumper, index) => {
    const flash = state.flashes[`bumper${index}`] ?? 0;
    ctx.save();
    ctx.shadowColor = COLORS.bumper;
    ctx.shadowBlur = flash > 0 ? 22 : 10;
    ctx.fillStyle = flash > 0 ? COLORS.bumperLit : "rgba(244, 114, 182, 0.25)";
    ctx.strokeStyle = COLORS.bumper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.bumper;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawSlings(ctx: CanvasRenderingContext2D, state: PinballState) {
  SLINGS.forEach((sling, index) => {
    const flash = (state.flashes[`sling${index}`] ?? 0) > 0;
    ctx.fillStyle = flash ? "rgba(74, 222, 128, 0.45)" : "rgba(74, 222, 128, 0.12)";
    ctx.beginPath();
    ctx.moveTo(sling.kick.x1, sling.kick.y1);
    for (const edge of sling.edges) ctx.lineTo(edge.x2, edge.y2);
    ctx.closePath();
    ctx.fill();
    neon(ctx, [sling.kick], COLORS.sling, flash ? 4 : 3);
    strokeSegments(ctx, sling.edges, "rgba(74, 222, 128, 0.5)", 2);
  });
}

function drawTargets(ctx: CanvasRenderingContext2D, state: PinballState) {
  TARGETS.forEach((target, index) => {
    const up = state.targets[index];
    if (up) neon(ctx, [target], COLORS.target, 5);
    else strokeSegments(ctx, [target], COLORS.targetDown, 5);
  });
}

function drawFlippers(ctx: CanvasRenderingContext2D, state: PinballState) {
  for (const flipper of state.flippers) {
    const s = flipperSegment(flipper);
    ctx.save();
    ctx.shadowColor = "#93c5fd";
    ctx.shadowBlur = flipper.pressed ? 12 : 4;
    strokeSegments(ctx, [s], COLORS.flipper, FLIPPER_THICKNESS * 2);
    ctx.restore();
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(s.x1, s.y1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlunger(ctx: CanvasRenderingContext2D, state: PinballState) {
  // 押している間は、ばねが縮んで強さのゲージが伸びる
  const power = state.charge === null ? 0 : Math.min(1, state.charge / PLUNGER_CHARGE_TIME);
  const top = PLUNGER_Y + 8 + power * 8;
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(PLUNGER_X - 9, top, 18, 4);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let y = top + 4; y < FIELD_HEIGHT; y += 3) {
    ctx.moveTo(PLUNGER_X - 6, y);
    ctx.lineTo(PLUNGER_X + 6, y + 1.5);
  }
  ctx.stroke();
  if (state.phase === "ready") {
    ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
    ctx.fillRect(LANE_LEFT + 3, 300, 4, 110);
    ctx.fillStyle = COLORS.laneLit;
    ctx.fillRect(LANE_LEFT + 3, 410 - 110 * power, 4, 110 * power);
  }
}

function drawBall(ctx: CanvasRenderingContext2D, state: PinballState) {
  if (state.phase === "drained" || state.phase === "over") return;
  const { x, y, r } = state.ball;
  const gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.5, COLORS.ball);
  gradient.addColorStop(1, "#64748b");
  ctx.save();
  ctx.shadowColor = "rgba(255, 255, 255, 0.6)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTexts(ctx: CanvasRenderingContext2D, state: PinballState, time: number) {
  ctx.textAlign = "center";
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`×${state.multiplier}`, 135, 92);
  if (ballSaveActive(state) && state.sinceLaunch < BALL_SAVE_SECONDS) {
    const blink = state.sinceLaunch > BALL_SAVE_SECONDS - 2 ? Math.floor(time * 6) % 2 === 0 : true;
    if (blink) {
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = COLORS.save;
      ctx.fillText("BALL SAVE", 135, 440);
    }
  }
  if (state.phase === "ready") {
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = "rgba(224, 231, 255, 0.8)";
    ctx.fillText(state.charge === null ? "押して離すと発射" : "はなすと発射！", 135, 270);
  }
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: PinballState,
  effects: CanvasEffects,
  time: number,
) {
  ctx.save();
  ctx.scale(width / FIELD_WIDTH, width / FIELD_WIDTH);
  applyShake(ctx, effects);
  drawBackground(ctx);
  drawLanes(ctx, state);
  drawTexts(ctx, state, time);
  neon(ctx, WALLS, COLORS.wall, 2.5);
  drawTargets(ctx, state);
  drawSlings(ctx, state);
  drawBumpers(ctx, state);
  drawPlunger(ctx, state);
  drawFlippers(ctx, state);
  drawBall(ctx, state);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
