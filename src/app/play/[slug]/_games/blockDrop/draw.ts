// ブロックドロップの Canvas 描画（React 非依存）
import {
  COLORS,
  DROP_BUMP_DURATION,
  DROP_BUMP_STRENGTH,
  DROP_TRAIL_DURATION,
  LINE_FALL_DELAY,
  LINE_FALL_DURATION,
  LINE_FLASH_DURATION,
  LOCK_FLASH_DURATION,
  NEXT_COUNT,
  PIECE_COLORS,
  POPUP_LIFETIME,
  SHAKE_DURATION,
} from "@/app/play/[slug]/_games/blockDrop/constants";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HIDDEN_ROWS,
  VISIBLE_ROWS,
  dropPosition,
  pieceCells,
  type BlockDropEvent,
  type BlockDropState,
} from "@/app/play/[slug]/_games/blockDrop/logic";
import { SHAPES, type PieceType, type Point } from "@/app/play/[slug]/_games/blockDrop/pieces";

// 論理座標: 1マス CELL。盤面の左右に HOLD・NEXT の欄を置く（side）か、盤面の上に横長の欄を置く（top）
export const CELL = 24;
export type FieldLayout = "side" | "top";
const SIDE_PANEL_WIDTH = CELL * 2.75;
const TOP_STRIP_HEIGHT = CELL * 2.8;
const BOARD_PX_WIDTH = CELL * BOARD_WIDTH;
const BOARD_PX_HEIGHT = CELL * VISIBLE_ROWS;

export function fieldSize(layout: FieldLayout): { width: number; height: number } {
  return layout === "side"
    ? { width: SIDE_PANEL_WIDTH * 2 + BOARD_PX_WIDTH, height: BOARD_PX_HEIGHT }
    : { width: BOARD_PX_WIDTH, height: TOP_STRIP_HEIGHT + BOARD_PX_HEIGHT };
}

function boardOrigin(layout: FieldLayout): { x: number; y: number } {
  return layout === "side" ? { x: SIDE_PANEL_WIDTH, y: 0 } : { x: 0, y: TOP_STRIP_HEIGHT };
}

const FONT = "Inter, system-ui, sans-serif";
const SHAKE_STRENGTH = 5;
const PARTICLE_LIFETIME = 0.6;

// ルールに関係しない見た目だけの状態。位置は盤面の左上を原点にした論理座標
export type Effects = {
  // 消えた段の光（見える範囲での段の番号）
  lineFlashes: { row: number; age: number }[];
  lockFlash: { cells: Point[]; age: number } | null;
  particles: { x: number; y: number; vx: number; vy: number; color: string; age: number }[];
  popups: { text: string; accent: boolean; offset: number; age: number }[];
  shake: number;
  // ハードドロップで落ちた跡（列ごとに、落ち始めた段から着地した段まで）
  trails: { x: number; from: number; to: number; color: string; age: number }[];
  // ハードドロップで盤面が沈み込む残り時間
  bump: number;
  // ラインを消したあと、上の段が落ちてくる動き。shifts[段] = その段が何段ぶん落ちたか（消したあとの盤面の段の番号）
  fall: { shifts: number[]; age: number } | null;
};

export function createEffects(): Effects {
  return {
    lineFlashes: [],
    lockFlash: null,
    particles: [],
    popups: [],
    shake: 0,
    trails: [],
    bump: 0,
    fall: null,
  };
}

export function shake(effects: Effects) {
  effects.shake = SHAKE_DURATION;
}

const CLEAR_NAMES = ["", "", "DOUBLE", "TRIPLE", "4 LINES!"];

// 消したあとの盤面の段ごとに、消す前から何段落ちたか
function fallShifts(clearedRows: number[]): number[] {
  const remaining = Array.from({ length: BOARD_HEIGHT }, (_, y) => y).filter((y) => !clearedRows.includes(y));
  const shifts = Array<number>(BOARD_HEIGHT).fill(0);
  remaining.forEach((original, i) => {
    const after = clearedRows.length + i;
    shifts[after] = after - original;
  });
  return shifts;
}

// 起きたことに合わせて演出を足す。before は操作する前の状態（消えた段の色と、落とす前のブロックの位置を取るため）
export function addEffects(effects: Effects, events: BlockDropEvent[], before: BlockDropState) {
  const popups: { text: string; accent: boolean }[] = [];
  for (const event of events) {
    if (event.type === "hardDrop") {
      const piece = before.active;
      if (piece && event.distance > 0) {
        // 列ごとに、ブロックの一番上の段から、着地したときの一番下の段まで
        const columns = new Map<number, { top: number; bottom: number }>();
        for (const { x, y } of pieceCells(piece)) {
          const column = columns.get(x);
          columns.set(x, { top: Math.min(column?.top ?? y, y), bottom: Math.max(column?.bottom ?? y, y) });
        }
        for (const [x, { top, bottom }] of columns) {
          effects.trails.push({
            x,
            from: top - HIDDEN_ROWS,
            to: bottom + event.distance - HIDDEN_ROWS + 1,
            color: PIECE_COLORS[piece.type],
            age: 0,
          });
        }
        effects.bump = DROP_BUMP_DURATION;
      }
    } else if (event.type === "lock") {
      effects.lockFlash = { cells: event.cells, age: 0 };
    } else if (event.type === "clear") {
      effects.fall = { shifts: fallShifts(event.rows), age: 0 };
      for (const row of event.rows) {
        const visibleRow = row - HIDDEN_ROWS;
        effects.lineFlashes.push({ row: visibleRow, age: 0 });
        for (let x = 0; x < BOARD_WIDTH; x++) {
          const type = before.board[row][x] ?? before.active?.type ?? "I";
          effects.particles.push({
            x: (x + 0.5) * CELL,
            y: (visibleRow + 0.5) * CELL,
            vx: (Math.random() - 0.5) * 220,
            vy: -60 - Math.random() * 160,
            color: PIECE_COLORS[type],
            age: 0,
          });
        }
      }
      const name = CLEAR_NAMES[event.rows.length];
      if (name) popups.push({ text: name, accent: event.rows.length === 4 });
      if (event.backToBack) popups.push({ text: "BACK to BACK", accent: true });
      if (event.combo > 0) popups.push({ text: `${event.combo + 1} コンボ`, accent: false });
      popups.push({ text: `+${event.points}`, accent: false });
    } else if (event.type === "levelUp") {
      popups.push({ text: `LEVEL ${event.level}`, accent: true });
    } else if (event.type === "gameOver") {
      shake(effects);
    }
  }
  popups.forEach((popup, i) => effects.popups.push({ ...popup, offset: i, age: 0 }));
}

export function updateEffects(effects: Effects, dt: number) {
  effects.lineFlashes = effects.lineFlashes
    .map((f) => ({ ...f, age: f.age + dt }))
    .filter((f) => f.age < LINE_FLASH_DURATION);
  if (effects.lockFlash) {
    effects.lockFlash.age += dt;
    if (effects.lockFlash.age >= LOCK_FLASH_DURATION) effects.lockFlash = null;
  }
  for (const p of effects.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 600 * dt;
    p.age += dt;
  }
  effects.particles = effects.particles.filter((p) => p.age < PARTICLE_LIFETIME);
  effects.popups = effects.popups.map((p) => ({ ...p, age: p.age + dt })).filter((p) => p.age < POPUP_LIFETIME);
  effects.shake = Math.max(0, effects.shake - dt);
  effects.trails = effects.trails.map((t) => ({ ...t, age: t.age + dt })).filter((t) => t.age < DROP_TRAIL_DURATION);
  effects.bump = Math.max(0, effects.bump - dt);
  if (effects.fall) {
    effects.fall.age += dt;
    if (effects.fall.age >= LINE_FALL_DELAY + LINE_FALL_DURATION) effects.fall = null;
  }
}

// 1マスのブロック（上と左を明るく、下を暗くして立体的に見せる）
function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const inset = size * 0.04;
  const s = size - inset * 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, s, s, size * 0.18);
  ctx.fill();
  ctx.fillStyle = COLORS.highlight;
  ctx.fillRect(x + inset + s * 0.15, y + inset + s * 0.1, s * 0.7, s * 0.14);
  ctx.fillStyle = COLORS.shadow;
  ctx.fillRect(x + inset + s * 0.1, y + inset + s * 0.82, s * 0.8, s * 0.1);
}

// 盤面の段・列から描く位置（盤面の左上が原点。見えない段は描かない）
function cellPosition(x: number, y: number): { px: number; py: number } | null {
  const row = y - HIDDEN_ROWS;
  if (row < 0) return null;
  return { px: x * CELL, py: row * CELL };
}

// HOLD・NEXT の小さなブロック。(cx, cy) を中心に置く
function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  cx: number,
  cy: number,
  size: number,
  dimmed: boolean,
) {
  const cells = SHAPES[type][0];
  const minX = Math.min(...cells.map((c) => c.x));
  const maxX = Math.max(...cells.map((c) => c.x));
  const minY = Math.min(...cells.map((c) => c.y));
  const maxY = Math.max(...cells.map((c) => c.y));
  const left = cx - ((maxX - minX + 1) * size) / 2;
  const top = cy - ((maxY - minY + 1) * size) / 2;
  ctx.globalAlpha = dimmed ? 0.35 : 1;
  for (const c of cells) {
    drawBlock(ctx, left + (c.x - minX) * size, top + (c.y - minY) * size, size, PIECE_COLORS[type]);
  }
  ctx.globalAlpha = 1;
}

function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

// 盤面の左右の欄（HOLD・LEVEL・LINES / NEXT）
function drawSidePanels(ctx: CanvasRenderingContext2D, state: BlockDropState) {
  const leftX = SIDE_PANEL_WIDTH / 2;
  const rightX = SIDE_PANEL_WIDTH + BOARD_PX_WIDTH + SIDE_PANEL_WIDTH / 2;
  const mini = CELL * 0.55;

  drawText(ctx, "HOLD", leftX, CELL * 0.7, 11, COLORS.label);
  if (state.hold) drawMiniPiece(ctx, state.hold, leftX, CELL * 2.2, mini, state.holdUsed);
  drawText(ctx, "LEVEL", leftX, CELL * 5, 11, COLORS.label);
  drawText(ctx, String(state.level), leftX, CELL * 6, 18, COLORS.text);
  drawText(ctx, "LINES", leftX, CELL * 7.6, 11, COLORS.label);
  drawText(ctx, String(state.lines), leftX, CELL * 8.6, 18, COLORS.text);

  drawText(ctx, "NEXT", rightX, CELL * 0.7, 11, COLORS.label);
  state.queue.slice(0, NEXT_COUNT).forEach((type, i) => {
    drawMiniPiece(ctx, type, rightX, CELL * (2.2 + i * 2.6), i === 0 ? mini : CELL * 0.45, false);
  });
}

// 盤面の上の横長の欄（左から HOLD・LEVEL と LINES・NEXT）。縦長のスマホで盤面を幅いっぱいに使うため
function drawTopStrip(ctx: CanvasRenderingContext2D, state: BlockDropState) {
  const labelY = CELL * 0.4;
  const pieceY = CELL * 1.6;
  const holdX = CELL * 1.05;
  drawText(ctx, "HOLD", holdX, labelY, 9, COLORS.label);
  if (state.hold) drawMiniPiece(ctx, state.hold, holdX, pieceY, CELL * 0.42, state.holdUsed);

  const statX = CELL * 3.1;
  drawText(ctx, "LEVEL", statX, labelY, 9, COLORS.label);
  drawText(ctx, String(state.level), statX, CELL * 1.05, 14, COLORS.text);
  drawText(ctx, "LINES", statX, CELL * 1.65, 9, COLORS.label);
  drawText(ctx, String(state.lines), statX, CELL * 2.3, 14, COLORS.text);

  drawText(ctx, "NEXT", CELL * 5.6, labelY, 9, COLORS.label);
  const nextX = [CELL * 5.6, CELL * 7.55, CELL * 9.1];
  state.queue.slice(0, NEXT_COUNT).forEach((type, i) => {
    drawMiniPiece(ctx, type, nextX[i], pieceY, i === 0 ? CELL * 0.45 : CELL * 0.34, false);
  });
}

// 消したあとに上の段が落ちてくる途中の、段のずれ（マス数。0 なら落ちきった）
function fallOffset(effects: Effects, row: number): number {
  const fall = effects.fall;
  if (!fall || fall.shifts[row] === 0) return 0;
  const t = Math.max(0, fall.age - LINE_FALL_DELAY) / LINE_FALL_DURATION;
  const eased = t >= 1 ? 1 : t * t;
  return -fall.shifts[row] * (1 - eased);
}

function drawBoard(ctx: CanvasRenderingContext2D, state: BlockDropState, effects: Effects) {
  ctx.fillStyle = COLORS.board;
  ctx.beginPath();
  ctx.roundRect(0, 0, BOARD_PX_WIDTH, BOARD_PX_HEIGHT, 6);
  ctx.fill();
  // ここから先は盤面の中だけに描く（落ちてくる段・沈み込みで外にはみ出さないように）
  ctx.clip();
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x++) {
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, BOARD_PX_HEIGHT);
  }
  for (let y = 1; y < VISIBLE_ROWS; y++) {
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(BOARD_PX_WIDTH, y * CELL);
  }
  ctx.stroke();

  // ハードドロップで落ちた跡（着地した位置に向かって濃くなる光の筋）
  for (const trail of effects.trails) {
    const top = Math.max(0, trail.from) * CELL;
    const bottom = trail.to * CELL;
    if (bottom <= top) continue;
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(1, trail.color);
    ctx.globalAlpha = 0.45 * (1 - trail.age / DROP_TRAIL_DURATION);
    ctx.fillStyle = gradient;
    ctx.fillRect(trail.x * CELL + CELL * 0.12, top, CELL * 0.76, bottom - top);
  }
  ctx.globalAlpha = 1;

  // 固定されたブロック（ゲームオーバー後は灰色）
  state.board.forEach((row, y) => {
    const offset = fallOffset(effects, y) * CELL;
    row.forEach((type, x) => {
      const pos = type && cellPosition(x, y);
      if (pos) drawBlock(ctx, pos.px, pos.py + offset, CELL, state.over ? COLORS.over : PIECE_COLORS[type]);
    });
  });

  if (state.active) {
    // 落ちる先の影（ゴースト）
    const ghost = dropPosition(state.board, state.active);
    ctx.strokeStyle = PIECE_COLORS[state.active.type];
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    for (const { x, y } of pieceCells(ghost)) {
      const pos = cellPosition(x, y);
      if (pos) {
        ctx.beginPath();
        ctx.roundRect(pos.px + 3, pos.py + 3, CELL - 6, CELL - 6, 4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const { x, y } of pieceCells(state.active)) {
      const pos = cellPosition(x, y);
      if (pos) drawBlock(ctx, pos.px, pos.py, CELL, PIECE_COLORS[state.active.type]);
    }
  }

  // 固定した瞬間の光
  if (effects.lockFlash) {
    ctx.fillStyle = COLORS.flash;
    ctx.globalAlpha = 0.5 * (1 - effects.lockFlash.age / LOCK_FLASH_DURATION);
    for (const { x, y } of effects.lockFlash.cells) {
      const pos = cellPosition(x, y);
      if (pos) ctx.fillRect(pos.px, pos.py, CELL, CELL);
    }
    ctx.globalAlpha = 1;
  }
  // 消えた段の光
  for (const flash of effects.lineFlashes) {
    ctx.fillStyle = COLORS.flash;
    ctx.globalAlpha = 0.85 * (1 - flash.age / LINE_FLASH_DURATION);
    ctx.fillRect(0, flash.row * CELL, BOARD_PX_WIDTH, CELL);
    ctx.globalAlpha = 1;
  }
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  layout: FieldLayout,
  state: BlockDropState,
  effects: Effects,
) {
  const field = fieldSize(layout);
  const origin = boardOrigin(layout);
  const scale = width / field.width;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, field.width, field.height);
  if (effects.shake > 0) {
    const strength = SHAKE_STRENGTH * (effects.shake / SHAKE_DURATION);
    ctx.translate((Math.random() - 0.5) * strength * 2, (Math.random() - 0.5) * strength * 2);
  }

  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, field.width, field.height);
  if (layout === "side") {
    drawSidePanels(ctx, state);
  } else {
    drawTopStrip(ctx, state);
  }

  // 盤面（ハードドロップの直後は少し沈み込む）
  const bump = DROP_BUMP_STRENGTH * (effects.bump / DROP_BUMP_DURATION);
  ctx.save();
  ctx.translate(origin.x, origin.y + bump);
  drawBoard(ctx, state, effects);
  ctx.restore();

  // 消えた段のかけらと、得点などの文字（盤面の中央から浮き上がる）。盤面の外にも飛び出してよい
  ctx.save();
  ctx.translate(origin.x, origin.y);
  for (const p of effects.particles) {
    ctx.globalAlpha = 1 - p.age / PARTICLE_LIFETIME;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const popup of effects.popups) {
    const t = popup.age / POPUP_LIFETIME;
    ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.font = `900 ${popup.accent ? 26 : 20}px ${FONT}`;
    const y = BOARD_PX_HEIGHT * 0.4 + popup.offset * 30 - t * 30;
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.board;
    ctx.strokeText(popup.text, BOARD_PX_WIDTH / 2, y);
    ctx.fillStyle = popup.accent ? COLORS.popupAccent : COLORS.popup;
    ctx.fillText(popup.text, BOARD_PX_WIDTH / 2, y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.restore();
}
