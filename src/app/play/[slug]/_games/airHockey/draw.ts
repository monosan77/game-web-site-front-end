// エアホッケーの描画（React 非依存）
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GOAL_WIDTH,
  MALLET_RADIUS,
  PUCK_RADIUS,
} from "@/app/play/[slug]/_games/airHockey/constants";
import type { Body, HockeyState } from "@/app/play/[slug]/_games/airHockey/logic";

// パックの残像（速いときだけ）。直近の位置を新しい順に持つ
export type Trail = { x: number; y: number }[];
export const TRAIL_LENGTH = 6;
// 残像を出し始める速さ
const TRAIL_SPEED = 380;

function drawTable(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = COLORS.table;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // ゴール前の半円（上は CPU、下はあなた）
  const center = FIELD_WIDTH / 2;
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.cpuCrease;
  ctx.beginPath();
  ctx.arc(center, 0, GOAL_WIDTH * 0.7, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = COLORS.playerCrease;
  ctx.beginPath();
  ctx.arc(center, FIELD_HEIGHT, GOAL_WIDTH * 0.7, Math.PI, Math.PI * 2);
  ctx.stroke();

  // 真ん中の線と円
  ctx.strokeStyle = COLORS.centerLine;
  ctx.beginPath();
  ctx.moveTo(0, FIELD_HEIGHT / 2);
  ctx.lineTo(FIELD_WIDTH, FIELD_HEIGHT / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(center, FIELD_HEIGHT / 2, 42, 0, Math.PI * 2);
  ctx.stroke();

  // ゴール（上下の辺の真ん中の暗い帯）
  ctx.fillStyle = COLORS.goal;
  const left = (FIELD_WIDTH - GOAL_WIDTH) / 2;
  ctx.fillRect(left, 0, GOAL_WIDTH, 6);
  ctx.fillRect(left, FIELD_HEIGHT - 6, GOAL_WIDTH, 6);
}

function drawMallet(ctx: CanvasRenderingContext2D, mallet: Body, color: string, light: string) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.18)";
  ctx.beginPath();
  ctx.arc(mallet.x + 2, mallet.y + 4, MALLET_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(mallet.x, mallet.y, MALLET_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(mallet.x, mallet.y, MALLET_RADIUS * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // 持ち手
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(mallet.x, mallet.y, MALLET_RADIUS * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

function drawPuck(ctx: CanvasRenderingContext2D, puck: Body, trail: Trail) {
  const speed = Math.hypot(puck.vx, puck.vy);
  if (speed > TRAIL_SPEED) {
    trail.forEach((point, i) => {
      ctx.globalAlpha = 0.25 * (1 - i / trail.length);
      ctx.fillStyle = COLORS.puck;
      ctx.beginPath();
      ctx.arc(point.x, point.y, PUCK_RADIUS * (1 - i / (trail.length * 2)), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
  ctx.beginPath();
  ctx.arc(puck.x + 1.5, puck.y + 3, PUCK_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.puck;
  ctx.beginPath();
  ctx.arc(puck.x, puck.y, PUCK_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.puckRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(puck.x, puck.y, PUCK_RADIUS * 0.6, 0, Math.PI * 2);
  ctx.stroke();
}

// width は Canvas の表示幅（CSS px）。論理座標を表示幅に合わせて描く
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: HockeyState,
  effects: CanvasEffects,
  trail: Trail,
) {
  const scale = width / FIELD_WIDTH;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  applyShake(ctx, effects);
  drawTable(ctx);
  // ゴールの間（再開待ち）はパックを消しておく
  if (state.phase !== "goal" && state.phase !== "over" && state.phase !== "matchEnd") {
    drawPuck(ctx, state.puck, trail);
  }
  drawMallet(ctx, state.cpu, COLORS.cpu, COLORS.cpuLight);
  drawMallet(ctx, state.player, COLORS.player, COLORS.playerLight);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
