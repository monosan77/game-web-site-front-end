// スネークの Canvas 描画（React 非依存）
import type { Direction } from "@/app/play/[slug]/_games/types";
import {
  BUMP_DURATION,
  BUMP_SCALE,
  BURST_DURATION,
  BURST_SPARKS,
  COLORS,
  CRASH_DURATION,
  POPUP_DURATION,
} from "@/app/play/[slug]/_games/snake/constants";
import { GRID_SIZE, type Point, type SnakeState } from "@/app/play/[slug]/_games/snake/logic";

export type Frame = {
  state: SnakeState;
  // 直前のマスでの体（補間用）。動いていないときは state.snake と同じ
  previousSnake: Point[];
  // 直前のマスから今のマスまでの進み具合（0〜1）
  progress: number;
  // リンゴの脈動・演出の時刻（ms）
  time: number;
  effects: Effects;
};

// 食べた・ぶつかったときの演出。座標はマス単位、start は始まった時刻（ms）
export type Effects = {
  bursts: { x: number; y: number; start: number }[];
  popups: { x: number; y: number; text: string; start: number }[];
  bumpStart: number | null;
  crash: { x: number; y: number; start: number } | null;
};

export function createEffects(): Effects {
  return { bursts: [], popups: [], bumpStart: null, crash: null };
}

// 終わった演出を取り除く
export function pruneEffects(effects: Effects, time: number) {
  effects.bursts = effects.bursts.filter((b) => time - b.start < BURST_DURATION);
  effects.popups = effects.popups.filter((p) => time - p.start < POPUP_DURATION);
  if (effects.bumpStart !== null && time - effects.bumpStart >= BUMP_DURATION) {
    effects.bumpStart = null;
  }
}

function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}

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

// 四隅を暗くして、盤面の中央に目が行くようにする
function drawVignette(ctx: CanvasRenderingContext2D, size: number) {
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.75);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, COLORS.vignette);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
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
    ctx.fillStyle = COLORS.obstacleEdge;
    ctx.beginPath();
    ctx.roundRect(x + size * 0.12, y + size * 0.1, size * 0.76, size * 0.14, size * 0.07);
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
  const bob = Math.sin(time / 260) * cell * 0.06;
  const cy = (food.y + 0.52) * cell + bob;
  const r = cell * 0.4 * (1 + 0.05 * Math.sin(time / 180));

  // 足元の影。リンゴが浮くと小さくなる
  ctx.fillStyle = COLORS.appleShadow;
  ctx.beginPath();
  ctx.ellipse(cx, (food.y + 0.92) * cell, r * (0.7 - bob / cell), r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // 本体（左右2つのふくらみ）
  ctx.save();
  ctx.shadowColor = COLORS.appleGlow;
  ctx.shadowBlur = cell * (0.7 + 0.3 * Math.sin(time / 180));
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

function strokePath(ctx: CanvasRenderingContext2D, path: Point[]) {
  ctx.beginPath();
  path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  // 長さ1のときも点として描かれるよう、同じ点まで線を引く
  if (path.length === 1) {
    ctx.lineTo(path[0].x, path[0].y);
  }
  ctx.stroke();
}

// 体は「縁取り → 本体（光る） → ツヤ」の3本の太い線を重ねて、丸みのある見た目にする
function drawSnake(ctx: CanvasRenderingContext2D, frame: Frame, cell: number) {
  const path = snakePath(frame).map((p) => ({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell }));
  const over = frame.state.over;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = over ? COLORS.snakeOverOutline : COLORS.snakeOutline;
  ctx.lineWidth = cell * 0.86;
  strokePath(ctx, path);

  ctx.save();
  if (!over) {
    ctx.shadowColor = COLORS.snakeGlow;
    ctx.shadowBlur = cell * 0.5;
  }
  ctx.strokeStyle = over ? COLORS.snakeOver : COLORS.snake;
  ctx.lineWidth = cell * 0.72;
  strokePath(ctx, path);
  ctx.restore();

  // 背中のうろこ模様（1マスおきの点）
  ctx.fillStyle = COLORS.snakeScale;
  for (let i = 2; i < path.length - 1; i += 2) {
    ctx.beginPath();
    ctx.arc(path[i].x, path[i].y, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }

  // 左上から光が当たっているように、少しずらした細い線でツヤを描く
  ctx.save();
  ctx.translate(-cell * 0.1, -cell * 0.12);
  ctx.strokeStyle = COLORS.snakeHighlight;
  ctx.lineWidth = cell * 0.18;
  strokePath(ctx, path);
  ctx.restore();

  drawHead(ctx, frame, path[0], cell);
}

function drawHead(ctx: CanvasRenderingContext2D, frame: Frame, head: Point, cell: number) {
  const over = frame.state.over;
  const { forward, side } = EYE_OFFSETS[frame.state.direction];

  // ときどき舌をチロッと出す
  if (!over && frame.time % 1800 < 220) {
    const base = { x: head.x + forward.x * cell * 0.42, y: head.y + forward.y * cell * 0.42 };
    const tip = { x: base.x + forward.x * cell * 0.22, y: base.y + forward.y * cell * 0.22 };
    ctx.strokeStyle = COLORS.tongue;
    ctx.lineWidth = Math.max(1.5, cell * 0.07);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y);
    for (const sign of [-1, 1]) {
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x + (forward.x + side.x * sign) * cell * 0.08, tip.y + (forward.y + side.y * sign) * cell * 0.08);
    }
    ctx.stroke();
  }

  const r = cell * 0.5;
  const gradient = ctx.createRadialGradient(head.x - r * 0.35, head.y - r * 0.4, r * 0.1, head.x, head.y, r);
  gradient.addColorStop(0, over ? COLORS.snakeOver : COLORS.snakeHeadLight);
  gradient.addColorStop(1, over ? COLORS.snakeOverOutline : COLORS.snakeHead);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
  ctx.fill();

  for (const sign of [-1, 1]) {
    const ex = head.x + forward.x * cell * 0.14 + side.x * sign * cell * 0.2;
    const ey = head.y + forward.y * cell * 0.14 + side.y * sign * cell * 0.2;
    ctx.fillStyle = COLORS.eyeWhite;
    ctx.beginPath();
    ctx.arc(ex, ey, cell * 0.14, 0, Math.PI * 2);
    ctx.fill();
    if (over) {
      // ぶつかったら目を「×」にする
      const d = cell * 0.07;
      ctx.strokeStyle = COLORS.eyePupil;
      ctx.lineWidth = Math.max(1.2, cell * 0.045);
      ctx.beginPath();
      ctx.moveTo(ex - d, ey - d);
      ctx.lineTo(ex + d, ey + d);
      ctx.moveTo(ex + d, ey - d);
      ctx.lineTo(ex - d, ey + d);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = COLORS.eyePupil;
    ctx.beginPath();
    ctx.arc(ex + forward.x * cell * 0.05, ey + forward.y * cell * 0.05, cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.eyeWhite;
    ctx.beginPath();
    ctx.arc(
      ex + forward.x * cell * 0.03 - cell * 0.03,
      ey + forward.y * cell * 0.03 - cell * 0.03,
      cell * 0.025,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

// 食べた場所から火花が散り、輪が広がる
function drawBursts(ctx: CanvasRenderingContext2D, effects: Effects, cell: number, time: number) {
  for (const burst of effects.bursts) {
    const t = Math.min(1, (time - burst.start) / BURST_DURATION);
    const cx = (burst.x + 0.5) * cell;
    const cy = (burst.y + 0.5) * cell;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = COLORS.popup;
    ctx.lineWidth = Math.max(1.5, cell * 0.16 * (1 - t));
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (0.4 + easeOut(t) * 1.1), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < BURST_SPARKS; i++) {
      // 向きは火花ごとに少しずつずらし、毎回同じ形にならないよう開始時刻で回す
      const angle = (i / BURST_SPARKS) * Math.PI * 2 + burst.start / 97;
      const distance = cell * (0.3 + easeOut(t) * (1 + (i % 3) * 0.3));
      ctx.fillStyle = COLORS.sparks[i % COLORS.sparks.length];
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(angle) * distance,
        cy + Math.sin(angle) * distance,
        cell * 0.15 * (1 - t * 0.6),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

// 食べた点数が浮かび上がって消える
function drawPopups(ctx: CanvasRenderingContext2D, effects: Effects, cell: number, time: number) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(cell * 0.75)}px system-ui, sans-serif`;
  ctx.lineJoin = "round";
  for (const popup of effects.popups) {
    const t = Math.min(1, (time - popup.start) / POPUP_DURATION);
    const x = (popup.x + 0.5) * cell;
    const y = (popup.y + 0.2) * cell - easeOut(t) * cell * 1.2;
    ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    ctx.strokeStyle = COLORS.popupStroke;
    ctx.lineWidth = Math.max(2, cell * 0.16);
    ctx.strokeText(popup.text, x, y);
    ctx.fillStyle = COLORS.popup;
    ctx.fillText(popup.text, x, y);
  }
  ctx.restore();
}

// ぶつかった場所に赤い光と衝撃の輪を出す
function drawCrash(ctx: CanvasRenderingContext2D, effects: Effects, cell: number, time: number) {
  const crash = effects.crash;
  if (!crash || time - crash.start >= CRASH_DURATION) {
    return;
  }
  const t = (time - crash.start) / CRASH_DURATION;
  const cx = (crash.x + 0.5) * cell;
  const cy = (crash.y + 0.5) * cell;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 2.2);
  glow.addColorStop(0, COLORS.crash);
  glow.addColorStop(1, "rgba(248, 113, 113, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell * 2.2, cy - cell * 2.2, cell * 4.4, cell * 4.4);
  ctx.strokeStyle = COLORS.crash;
  ctx.lineWidth = Math.max(1.5, cell * 0.15 * (1 - t));
  for (const delay of [0, 0.2]) {
    const k = Math.max(0, t - delay) / (1 - delay);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (0.5 + easeOut(k) * 2.5), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// size は Canvas の表示サイズ（CSS px）。ctx には devicePixelRatio の拡大をかけておく
export function drawFrame(ctx: CanvasRenderingContext2D, size: number, frame: Frame) {
  const cell = size / GRID_SIZE;
  const { effects, time } = frame;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  // 食べた瞬間、盤面を中央からわずかに弾ませる
  if (effects.bumpStart !== null) {
    const t = Math.min(1, (time - effects.bumpStart) / BUMP_DURATION);
    const scale = 1 + BUMP_SCALE * Math.sin(t * Math.PI);
    ctx.translate(size / 2, size / 2);
    ctx.scale(scale, scale);
    ctx.translate(-size / 2, -size / 2);
  }
  drawBoard(ctx, cell);
  drawVignette(ctx, size);
  drawObstacles(ctx, frame.state.obstacles, cell);
  drawPendingObstacles(ctx, frame.state, cell, frame.time);
  if (frame.state.food) {
    drawApple(ctx, frame.state.food, cell, frame.time);
  }
  drawSnake(ctx, frame, cell);
  drawBursts(ctx, effects, cell, time);
  drawCrash(ctx, effects, cell, time);
  drawPopups(ctx, effects, cell, time);
  ctx.restore();
}
