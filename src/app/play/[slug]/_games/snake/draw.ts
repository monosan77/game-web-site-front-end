// スネークの Canvas 描画（React 非依存）
import type { Direction } from "@/app/play/[slug]/_games/types";
import { COLORS } from "@/app/play/[slug]/_games/snake/constants";
import { GRID_SIZE, type Point, type SnakeState } from "@/app/play/[slug]/_games/snake/logic";

export type Frame = {
  state: SnakeState;
  // 直前のマスでの体（補間用）。動いていないときは state.snake と同じ
  previousSnake: Point[];
  // 直前のマスから今のマスまでの進み具合（0〜1）
  progress: number;
  // リンゴの脈動アニメーション用の時刻（ms）
  time: number;
};

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function drawBoard(ctx: CanvasRenderingContext2D, cell: number) {
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.cellLight : COLORS.cellDark;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

// 障害物は少し立体的に見えるよう、上面を明るくした角丸のブロックで描く
function drawObstacles(ctx: CanvasRenderingContext2D, obstacles: Point[], cell: number) {
  const inset = cell * 0.06;
  const size = cell - inset * 2;
  const radius = cell * 0.18;
  for (const p of obstacles) {
    const x = p.x * cell + inset;
    const y = p.y * cell + inset;
    ctx.fillStyle = COLORS.obstacle;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fill();
    ctx.fillStyle = COLORS.obstacleTop;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size * 0.78, radius);
    ctx.fill();
  }
}

// これから出現する障害物。予告中は点滅する枠、予告後に体がどくのを待っている間は薄いブロックで描く
function drawPendingObstacles(ctx: CanvasRenderingContext2D, state: SnakeState, cell: number, time: number) {
  const inset = cell * 0.12;
  const size = cell - inset * 2;
  const radius = cell * 0.18;
  const warning = state.warningSteps > 0;
  ctx.save();
  if (warning) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time / 160));
    ctx.strokeStyle = COLORS.obstacleWarning;
    ctx.lineWidth = Math.max(1.5, cell * 0.1);
    ctx.setLineDash([cell * 0.2, cell * 0.12]);
  } else {
    ctx.fillStyle = COLORS.obstacleWaiting;
  }
  for (const p of state.pendingObstacles) {
    ctx.beginPath();
    ctx.roundRect(p.x * cell + inset, p.y * cell + inset, size, size, radius);
    if (warning) {
      ctx.stroke();
    } else {
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawApple(ctx: CanvasRenderingContext2D, food: Point, cell: number, time: number) {
  const cx = (food.x + 0.5) * cell;
  const cy = (food.y + 0.55) * cell;
  const r = cell * 0.4 * (1 + 0.06 * Math.sin(time / 180));

  // 本体（左右2つのふくらみ）
  ctx.save();
  ctx.shadowColor = COLORS.appleGlow;
  ctx.shadowBlur = cell * 0.5;
  ctx.fillStyle = COLORS.apple;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.32, cy, r * 0.72, r * 0.85, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + r * 0.32, cy, r * 0.72, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 下側の影とハイライト
  ctx.fillStyle = COLORS.appleShade;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.45, r * 0.75, r * 0.35, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = COLORS.appleHighlight;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.45, cy - r * 0.3, r * 0.16, r * 0.26, -Math.PI / 6, 0, Math.PI * 2);
  ctx.fill();

  // 軸と葉っぱ
  ctx.strokeStyle = COLORS.appleStem;
  ctx.lineWidth = Math.max(1.5, cell * 0.07);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.7);
  ctx.quadraticCurveTo(cx + r * 0.05, cy - r * 1.05, cx + r * 0.2, cy - r * 1.15);
  ctx.stroke();
  ctx.fillStyle = COLORS.appleLeaf;
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.45, cy - r * 1.0, r * 0.35, r * 0.16, -Math.PI / 6, 0, Math.PI * 2);
  ctx.fill();
}

// 体を「頭 → 各マスの中心 → 尻尾」を結ぶ太い線で描き、頭と尻尾だけマスの間を補間して滑らかに動かす
function snakePath({ state, previousSnake, progress }: Frame): Point[] {
  const { snake } = state;
  if (snake.length < 2 || previousSnake === snake) {
    return snake;
  }
  const head = lerp(snake[1], snake[0], progress);
  const grew = snake.length > previousSnake.length;
  const tail = grew ? [] : [lerp(previousSnake[previousSnake.length - 1], snake[snake.length - 1], progress)];
  return [head, ...snake.slice(1), ...tail];
}

const EYE_OFFSETS: Record<Direction, { forward: Point; side: Point }> = {
  up: { forward: { x: 0, y: -1 }, side: { x: 1, y: 0 } },
  down: { forward: { x: 0, y: 1 }, side: { x: 1, y: 0 } },
  left: { forward: { x: -1, y: 0 }, side: { x: 0, y: 1 } },
  right: { forward: { x: 1, y: 0 }, side: { x: 0, y: 1 } },
};

function drawSnake(ctx: CanvasRenderingContext2D, frame: Frame, cell: number) {
  const path = snakePath(frame).map((p) => ({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell }));
  const over = frame.state.over;

  ctx.strokeStyle = over ? COLORS.snakeOver : COLORS.snake;
  ctx.lineWidth = cell * 0.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  // 長さ1のときも点として描かれるよう、同じ点まで線を引く
  if (path.length === 1) {
    ctx.lineTo(path[0].x, path[0].y);
  }
  ctx.stroke();

  const head = path[0];
  ctx.fillStyle = over ? COLORS.snakeOver : COLORS.snakeHead;
  ctx.beginPath();
  ctx.arc(head.x, head.y, cell * 0.48, 0, Math.PI * 2);
  ctx.fill();

  const { forward, side } = EYE_OFFSETS[frame.state.direction];
  for (const sign of [-1, 1]) {
    const ex = head.x + forward.x * cell * 0.14 + side.x * sign * cell * 0.2;
    const ey = head.y + forward.y * cell * 0.14 + side.y * sign * cell * 0.2;
    ctx.fillStyle = COLORS.eyeWhite;
    ctx.beginPath();
    ctx.arc(ex, ey, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.eyePupil;
    ctx.beginPath();
    ctx.arc(ex + forward.x * cell * 0.05, ey + forward.y * cell * 0.05, cell * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }
}

// size は Canvas の表示サイズ（CSS px）。ctx には devicePixelRatio の拡大をかけておく
export function drawFrame(ctx: CanvasRenderingContext2D, size: number, frame: Frame) {
  const cell = size / GRID_SIZE;
  ctx.clearRect(0, 0, size, size);
  drawBoard(ctx, cell);
  drawObstacles(ctx, frame.state.obstacles, cell);
  drawPendingObstacles(ctx, frame.state, cell, frame.time);
  if (frame.state.food) {
    drawApple(ctx, frame.state.food, cell, frame.time);
  }
  drawSnake(ctx, frame, cell);
}
