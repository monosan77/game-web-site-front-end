// ピンボールの描画（React 非依存）。座標は論理座標で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import type { Segment } from "@/app/play/[slug]/_games/circlePhysics";
import {
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FLIPPER_THICKNESS,
  HOLE_LOCKS_FOR_MULTIBALL,
  ITEM_BLINK,
  PLUNGER_CHARGE_TIME,
  type ItemKind,
} from "@/app/play/[slug]/_games/pinball/constants";
import {
  ballSaveActive,
  flipperSegment,
  isMultiball,
  itemRadius,
  scoreMultiplier,
  type Ball,
  type PinballState,
} from "@/app/play/[slug]/_games/pinball/logic";
import {
  BUMPERS,
  HOLE,
  LANE_LEFT,
  LANE_RADIUS,
  LANES,
  PLUNGER_X,
  PLUNGER_Y,
  SLINGS,
  SPINNER,
  TARGETS,
  WALLS,
} from "@/app/play/[slug]/_games/pinball/table";

// アイテムの名前（下に小さく出す）と、中に描く印
export const ITEM_LABELS: Record<ItemKind, { name: string; mark: string }> = {
  bonus: { name: "ボーナス", mark: "★" },
  save: { name: "セーブ", mark: "S" },
  double: { name: "得点2倍", mark: "×2" },
  multi: { name: "マルチボール", mark: "●●" },
};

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

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
  const { x, y, r } = ball;
  const gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.5, COLORS.ball);
  gradient.addColorStop(1, "#64748b");
  ctx.save();
  // 穴に止まっている玉は、沈んで見えるよう小さく暗くする
  if (ball.hold > 0) ctx.globalAlpha = 0.55;
  ctx.shadowColor = "rgba(255, 255, 255, 0.6)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, ball.hold > 0 ? r * 0.8 : r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBalls(ctx: CanvasRenderingContext2D, state: PinballState) {
  if (state.phase === "drained" || state.phase === "over") return;
  for (const ball of state.balls) drawBall(ctx, ball);
}

// 穴と、マルチボールまでの数を示すランプ
function drawHole(ctx: CanvasRenderingContext2D, state: PinballState, time: number) {
  const flash = (state.flashes.hole ?? 0) > 0;
  ctx.save();
  ctx.shadowColor = COLORS.hole;
  ctx.shadowBlur = flash ? 20 : 8;
  ctx.fillStyle = "#020617";
  ctx.strokeStyle = COLORS.hole;
  ctx.lineWidth = flash ? 3 : 2;
  ctx.beginPath();
  ctx.arc(HOLE.x, HOLE.y, HOLE.drawR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const multiball = isMultiball(state);
  for (let i = 0; i < HOLE_LOCKS_FOR_MULTIBALL; i++) {
    // マルチボール中は、ジャックポットを狙えることを知らせるため点滅させる
    const lit = multiball ? Math.floor(time * 4) % 2 === 0 : i < state.locks;
    ctx.fillStyle = lit ? COLORS.hole : "rgba(167, 139, 250, 0.2)";
    ctx.beginPath();
    ctx.arc(HOLE.x - 5 + i * 10, HOLE.y + HOLE.drawR + 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.font = `bold 7px ${FONT}`;
  ctx.fillStyle = multiball ? COLORS.hole : "rgba(196, 181, 253, 0.7)";
  ctx.fillText(multiball ? "JACKPOT" : "LOCK", HOLE.x, HOLE.y - HOLE.drawR - 4);
}

// スピナー: 横から見た板が回るように、太さを角度で変える
function drawSpinner(ctx: CanvasRenderingContext2D, state: PinballState) {
  const { x1, x2, y } = SPINNER;
  const open = Math.abs(Math.sin(state.spinnerAngle));
  const spinning = state.spinnerSpeed !== 0;
  ctx.save();
  ctx.shadowColor = COLORS.spinner;
  ctx.shadowBlur = spinning ? 12 : 5;
  ctx.fillStyle = spinning ? COLORS.spinner : "rgba(34, 211, 238, 0.75)";
  const height = 1.5 + open * 6;
  ctx.fillRect(x1 + 2, y - height / 2, x2 - x1 - 4, height);
  ctx.restore();
  ctx.fillStyle = "#94a3b8";
  for (const x of [x1, x2]) {
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItem(ctx: CanvasRenderingContext2D, state: PinballState, time: number) {
  const item = state.item;
  if (!item) return;
  // 消える前は点滅する
  if (item.life < ITEM_BLINK && Math.floor(time * 8) % 2 === 0) return;
  const color = COLORS.items[item.kind];
  const grow = Math.min(1, item.age / 0.25);
  const r = itemRadius(item) * (0.4 + 0.6 * grow);
  const solid = item.hits > 1;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12 + Math.sin(time * 6) * 4;
  ctx.fillStyle = solid ? color : "rgba(15, 23, 42, 0.6)";
  ctx.strokeStyle = color;
  ctx.lineWidth = solid ? 2.5 : 2;
  if (!solid) ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(item.x, item.y);
  // 当てるたびにひびが増える
  if (solid && item.hitsLeft < item.hits) {
    ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const cracks = (item.hits - item.hitsLeft) * 2;
    for (let i = 0; i < cracks; i++) {
      const a = i * 2.4 + 0.5;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
      ctx.lineTo(Math.cos(a + 0.35) * r, Math.sin(a + 0.35) * r);
    }
    ctx.stroke();
  }
  const label = ITEM_LABELS[item.kind];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = solid ? "#0f172a" : color;
  ctx.font = `bold ${label.mark.length > 1 ? 7 : 9}px ${FONT}`;
  ctx.fillText(label.mark, 0, 0.5);
  ctx.textBaseline = "alphabetic";
  // あと何回当てるか（まわりの点。光っている数が残り）
  if (solid) {
    for (let i = 0; i < item.hits; i++) {
      const a = -Math.PI / 2 + (i - (item.hits - 1) / 2) * 0.7;
      ctx.fillStyle = i < item.hitsLeft ? "#f8fafc" : "rgba(248, 250, 252, 0.2)";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.font = `bold 7px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(label.name, 0, r + 10);
  ctx.restore();
}

function drawTexts(ctx: CanvasRenderingContext2D, state: PinballState, time: number) {
  ctx.textAlign = "center";
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`×${scoreMultiplier(state)}`, 135, 88);
  // 倍率の内訳（マルチボール・得点2倍）
  const notes: string[] = [];
  if (isMultiball(state)) notes.push("マルチボール ×2");
  if (state.doubleTimer > 0) notes.push(`得点2倍 ${Math.ceil(state.doubleTimer)}`);
  if (notes.length > 0) {
    ctx.font = `bold 8px ${FONT}`;
    ctx.fillStyle = COLORS.laneLit;
    ctx.fillText(notes.join(" ・ "), 135, 99);
  }
  if (ballSaveActive(state)) {
    const blink = state.saveTimer < 2 ? Math.floor(time * 6) % 2 === 0 : true;
    if (blink) {
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = COLORS.save;
      ctx.fillText("BALL SAVE", 135, 440);
    }
  }
  if (state.phase === "ready") {
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = "rgba(224, 231, 255, 0.8)";
    ctx.fillText(state.charge === null ? "押して離すと発射" : "はなすと発射！", 135, 322);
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
  drawSpinner(ctx, state);
  drawHole(ctx, state, time);
  drawSlings(ctx, state);
  drawBumpers(ctx, state);
  drawItem(ctx, state, time);
  drawPlunger(ctx, state);
  drawFlippers(ctx, state);
  drawBalls(ctx, state);
  drawCanvasEffects(ctx, effects);
  ctx.restore();
}
