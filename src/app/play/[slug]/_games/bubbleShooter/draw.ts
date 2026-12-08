// バブルシューターの描画（React 非依存）。座標は論理座標で描き、呼ぶ側で拡大する
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import {
  BANNER_TIME,
  BUBBLE_COLORS,
  FIELD_COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GUIDE_BOUNCES,
  NEXT_X,
  NEXT_Y,
  RADIUS,
  ROW_HEIGHT,
  SHOOTER_X,
  SHOOTER_Y,
} from "@/app/play/[slug]/_games/bubbleShooter/constants";
import {
  DEAD_LINE_Y,
  attachCell,
  cellX,
  cellY,
  forEachBubble,
  isOver,
  traceShot,
  type BubbleState,
} from "@/app/play/[slug]/_games/bubbleShooter/logic";
import { STAGES } from "@/app/play/[slug]/_games/bubbleShooter/stages";

const FONT = "Inter, system-ui, sans-serif";

// 見た目だけの動き（ルールには関係しない）
export type BubbleVisuals = {
  // 表示している天井の段数。下がるときに少しずつ追いつかせる
  ceiling: number;
  // 落ちていく玉
  falling: { x: number; y: number; vx: number; vy: number; color: number; spin: number }[];
  // 消えていく玉（age は 0〜1）
  popping: { x: number; y: number; color: number; age: number }[];
};

export function createVisuals(): BubbleVisuals {
  return { ceiling: 0, falling: [], popping: [] };
}

// 色ごとの模様。色の見分けがつきにくくても形で分かるようにする
function drawMark(ctx: CanvasRenderingContext2D, color: number, r: number) {
  const s = r * 0.36;
  ctx.fillStyle = BUBBLE_COLORS[color].mark;
  ctx.strokeStyle = BUBBLE_COLORS[color].mark;
  ctx.lineWidth = r * 0.14;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  switch (color) {
    case 0: // 赤: まる
      ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 1: // 黄: 三角
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.95, s * 0.7);
      ctx.lineTo(-s * 0.95, s * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    case 2: // 緑: ひし形
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 3: // 青: 十字
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
      break;
    case 4: // 紫: 輪
      ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      break;
    default: // 橙: 星
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? s * 1.1 : s * 0.45;
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
      break;
  }
}

export function drawBubble(
  ctx: CanvasRenderingContext2D,
  color: number,
  x: number,
  y: number,
  r = RADIUS,
  alpha = 1,
  angle = 0,
) {
  const palette = BUBBLE_COLORS[color];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const gradient = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.25, palette.fill);
  gradient.addColorStop(1, palette.edge);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.rotate(angle);
  drawMark(ctx, color, r);
  ctx.restore();
}

function drawField(ctx: CanvasRenderingContext2D, state: BubbleState, visuals: BubbleVisuals, time: number) {
  ctx.fillStyle = FIELD_COLORS.background;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // 下の発射台のまわり
  ctx.fillStyle = FIELD_COLORS.bottom;
  ctx.fillRect(0, DEAD_LINE_Y, FIELD_WIDTH, FIELD_HEIGHT - DEAD_LINE_Y);

  // 下の線。あと1回で天井が下がって終わりになるときは赤く点滅する
  const danger =
    state.phase === "over" ||
    (state.misses === state.missLimit - 1 && wouldBeOverAfterCeiling(state) && state.phase !== "clear");
  const blink = danger && Math.floor(time * 5) % 2 === 0;
  ctx.strokeStyle = blink ? FIELD_COLORS.deadLineWarning : FIELD_COLORS.deadLine;
  ctx.lineWidth = danger ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, DEAD_LINE_Y);
  ctx.lineTo(FIELD_WIDTH, DEAD_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  // 天井（下がった分の板）
  const ceilingBottom = visuals.ceiling * ROW_HEIGHT;
  if (ceilingBottom > 0) {
    ctx.fillStyle = FIELD_COLORS.ceiling;
    ctx.fillRect(0, 0, FIELD_WIDTH, ceilingBottom);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 2;
    for (let y = ROW_HEIGHT; y < ceilingBottom; y += ROW_HEIGHT) {
      ctx.beginPath();
      ctx.moveTo(0, ceilingBottom - y);
      ctx.lineTo(FIELD_WIDTH, ceilingBottom - y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = FIELD_COLORS.ceilingEdge;
  ctx.fillRect(0, ceilingBottom - 3, FIELD_WIDTH, 3);
}

// 次に天井が下がったら終わりになるか
function wouldBeOverAfterCeiling(state: BubbleState): boolean {
  return isOver({ ...state, ceiling: state.ceiling + 1 });
}

function drawGrid(ctx: CanvasRenderingContext2D, state: BubbleState, visuals: BubbleVisuals) {
  const top = visuals.ceiling * ROW_HEIGHT;
  forEachBubble(state.grid, (row, col, color) => {
    drawBubble(ctx, color, cellX(row, col), top + RADIUS + row * ROW_HEIGHT);
  });
}

function drawGuide(ctx: CanvasRenderingContext2D, state: BubbleState) {
  if (state.phase !== "aiming") return;
  const points = traceShot(state, state.angle, GUIDE_BOUNCES);
  ctx.strokeStyle = FIELD_COLORS.guide;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // くっつくマスに、うすく輪を出す（跳ね返りの回数を超えて続くときは出さない）
  const last = points[points.length - 1];
  const cell = points.length - 2 <= GUIDE_BOUNCES ? attachCell(state.grid, state.ceiling, last.x, last.y) : null;
  if (cell) {
    ctx.strokeStyle = BUBBLE_COLORS[state.current].edge;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cellX(cell.row, cell.col), cellY(cell.row, state.ceiling), RADIUS - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawShooter(ctx: CanvasRenderingContext2D, state: BubbleState) {
  // 発射台（向きの矢印）
  ctx.save();
  ctx.translate(SHOOTER_X, SHOOTER_Y);
  ctx.rotate(-state.angle);
  ctx.fillStyle = FIELD_COLORS.ceiling;
  ctx.beginPath();
  ctx.moveTo(RADIUS + 18, 0);
  ctx.lineTo(RADIUS + 4, -9);
  ctx.lineTo(RADIUS + 4, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = FIELD_COLORS.wall;
  ctx.beginPath();
  ctx.arc(SHOOTER_X, SHOOTER_Y, RADIUS + 4, 0, Math.PI * 2);
  ctx.fill();

  if (state.phase === "aiming" || state.phase === "flying") {
    drawBubble(ctx, state.current, SHOOTER_X, SHOOTER_Y);
  }
  // 次の玉（タップで入れ替え）
  ctx.fillStyle = FIELD_COLORS.wall;
  ctx.beginPath();
  ctx.arc(NEXT_X, NEXT_Y, RADIUS * 0.75 + 4, 0, Math.PI * 2);
  ctx.fill();
  if (state.phase !== "over") drawBubble(ctx, state.next, NEXT_X, NEXT_Y, RADIUS * 0.75);
  ctx.fillStyle = FIELD_COLORS.textSub;
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("つぎ", NEXT_X, NEXT_Y - RADIUS - 4);
}

// 右下: 面の番号と、天井が下がるまでの残り
function drawStatus(ctx: CanvasRenderingContext2D, state: BubbleState) {
  const x = FIELD_WIDTH - 62;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = FIELD_COLORS.text;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(`STAGE ${state.stage}`, x, DEAD_LINE_Y + 24);
  const left = state.missLimit - state.misses;
  const gap = 11;
  const start = x - ((state.missLimit - 1) * gap) / 2;
  for (let i = 0; i < state.missLimit; i++) {
    ctx.fillStyle = i < left ? FIELD_COLORS.missDot : FIELD_COLORS.missDotUsed;
    ctx.beginPath();
    ctx.arc(start + i * gap, DEAD_LINE_Y + 45, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = FIELD_COLORS.textSub;
  ctx.font = `bold 9px ${FONT}`;
  ctx.fillText("天井が下がるまで", x, DEAD_LINE_Y + 60);
}

function drawShot(ctx: CanvasRenderingContext2D, state: BubbleState) {
  if (state.shot) drawBubble(ctx, state.shot.color, state.shot.x, state.shot.y);
}

function drawMoving(ctx: CanvasRenderingContext2D, visuals: BubbleVisuals) {
  for (const bubble of visuals.popping) {
    drawBubble(ctx, bubble.color, bubble.x, bubble.y, RADIUS * (1 + bubble.age * 0.4), 1 - bubble.age);
  }
  for (const bubble of visuals.falling) {
    drawBubble(ctx, bubble.color, bubble.x, bubble.y, RADIUS, 1, bubble.spin);
  }
}

// 面の始めの「STAGE N」と、クリアの表示
function drawBanner(ctx: CanvasRenderingContext2D, state: BubbleState) {
  let title: string | null = null;
  let sub = "";
  let alpha = 1;
  if (state.phase === "clear") {
    title = "CLEAR!";
    sub = `撃った数 ${state.shots}`;
    alpha = Math.min(1, state.clearTime * 4);
  } else if (state.stageTime < BANNER_TIME && state.phase !== "over") {
    title = `STAGE ${state.stage}`;
    sub = STAGES[state.stage - 1]?.name ?? "エンドレス";
    alpha = Math.min(1, (BANNER_TIME - state.stageTime) * 3);
  }
  if (!title) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = DEAD_LINE_Y / 2 + 40;
  ctx.fillStyle = FIELD_COLORS.banner;
  ctx.fillRect(0, y - 34, FIELD_WIDTH, 64);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText(title, FIELD_WIDTH / 2, y - 8);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillText(sub, FIELD_WIDTH / 2, y + 18);
  ctx.restore();
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  state: BubbleState,
  visuals: BubbleVisuals,
  effects: CanvasEffects,
  time: number,
) {
  ctx.save();
  ctx.scale(width / FIELD_WIDTH, width / FIELD_WIDTH);
  applyShake(ctx, effects);
  drawField(ctx, state, visuals, time);
  drawGuide(ctx, state);
  drawGrid(ctx, state, visuals);
  drawShooter(ctx, state);
  drawStatus(ctx, state);
  drawShot(ctx, state);
  drawMoving(ctx, visuals);
  drawCanvasEffects(ctx, effects);
  drawBanner(ctx, state);
  ctx.restore();
}
