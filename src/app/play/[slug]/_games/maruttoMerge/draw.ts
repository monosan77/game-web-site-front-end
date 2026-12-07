// まるっとマージの描画（React 非依存）。座標は論理座標で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  BOX_COLORS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  HOLD_Y,
  LINE_Y,
} from "@/app/play/[slug]/_games/maruttoMerge/constants";
import { canDrop, clampDropX, radiusOf, type MergeState } from "@/app/play/[slug]/_games/maruttoMerge/logic";

// 「つぎ」の玉を出す場所と、そこでの大きさの上限
const NEXT_X = FIELD_WIDTH - 30;
const NEXT_Y = 34;
const NEXT_MAX_RADIUS = 16;

// まるい生き物を1つ描く。表情は段階で変える
export function drawCreature(
  ctx: CanvasRenderingContext2D,
  level: number,
  x: number,
  y: number,
  r: number,
  angle = 0,
  alpha = 1,
) {
  const color = COLORS[level - 1];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);

  // からだ
  ctx.fillStyle = color.fill;
  ctx.strokeStyle = color.edge;
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // つや
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // ほっぺ（3段階目から）
  if (level >= 3) {
    ctx.fillStyle = BOX_COLORS.cheek;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.45, r * 0.18, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 目と口。段階で表情を変える（点の目 / にっこり / 大きな目）
  const eyeX = r * 0.3;
  const eyeY = -r * 0.05;
  ctx.fillStyle = BOX_COLORS.face;
  ctx.strokeStyle = BOX_COLORS.face;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  const style = level % 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    if (style === 1) {
      ctx.arc(side * eyeX, eyeY, Math.max(1.3, r * 0.07), 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 2) {
      ctx.arc(side * eyeX, eyeY + r * 0.04, r * 0.1, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.arc(side * eyeX, eyeY, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(side * eyeX + r * 0.035, eyeY - r * 0.04, r * 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = BOX_COLORS.face;
    }
  }
  ctx.beginPath();
  if (level >= 6) {
    // 口を開けて笑う
    ctx.arc(0, r * 0.16, r * 0.12, 0, Math.PI);
    ctx.fill();
  } else {
    ctx.arc(0, r * 0.14, r * 0.1, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBox(ctx: CanvasRenderingContext2D, state: MergeState, time: number) {
  ctx.fillStyle = BOX_COLORS.background;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.fillStyle = BOX_COLORS.top;
  ctx.fillRect(0, 0, FIELD_WIDTH, LINE_Y);

  // はみ出しの線。はみ出している間は赤く点滅する
  const warning = state.overTime > 0 || state.phase === "over";
  const blink = warning && Math.floor(time * 6) % 2 === 0;
  ctx.strokeStyle = blink ? BOX_COLORS.lineWarning : BOX_COLORS.line;
  ctx.lineWidth = warning ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, LINE_Y);
  ctx.lineTo(FIELD_WIDTH, LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHeld(ctx: CanvasRenderingContext2D, state: MergeState) {
  if (state.phase !== "playing") return;
  const r = radiusOf(state.held);
  const x = clampDropX(state.dropX, state.held);
  // 落ちる先のガイド
  ctx.strokeStyle = BOX_COLORS.guide;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(x, HOLD_Y + r);
  ctx.lineTo(x, FIELD_HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);
  drawCreature(ctx, state.held, x, HOLD_Y, r, 0, canDrop(state) ? 1 : 0.35);
}

function drawNext(ctx: CanvasRenderingContext2D, state: MergeState) {
  ctx.fillStyle = "rgba(124, 45, 18, 0.55)";
  ctx.font = "bold 10px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("つぎ", NEXT_X, 12);
  drawCreature(ctx, state.next, NEXT_X, NEXT_Y, Math.min(NEXT_MAX_RADIUS, radiusOf(state.next)));
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: MergeState,
  effects: CanvasEffects,
  time: number,
) {
  ctx.save();
  ctx.scale(width / FIELD_WIDTH, width / FIELD_WIDTH);
  applyShake(ctx, effects);
  drawBox(ctx, state, time);
  drawNext(ctx, state);
  drawHeld(ctx, state);
  for (const ball of state.balls) drawCreature(ctx, ball.level, ball.x, ball.y, ball.r, ball.angle);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
