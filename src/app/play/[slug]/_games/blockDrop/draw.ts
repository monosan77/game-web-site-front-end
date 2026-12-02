// ブロックドロップの Canvas 描画（React 非依存）
import {
  COLORS,
  LINE_FLASH_DURATION,
  LOCK_FLASH_DURATION,
  NEXT_COUNT,
  PIECE_COLORS,
  POPUP_LIFETIME,
  SHAKE_DURATION,
} from "@/app/play/[slug]/_games/blockDrop/constants";
import {
  BOARD_WIDTH,
  HIDDEN_ROWS,
  VISIBLE_ROWS,
  dropPosition,
  pieceCells,
  type BlockDropEvent,
  type BlockDropState,
} from "@/app/play/[slug]/_games/blockDrop/logic";
import { SHAPES, type PieceType, type Point } from "@/app/play/[slug]/_games/blockDrop/pieces";

// 論理座標: 1マス CELL。左に HOLD・レベル、右に NEXT の欄を置く
export const CELL = 24;
const PANEL_WIDTH = CELL * 3.5;
const BOARD_X = PANEL_WIDTH;
export const FIELD_WIDTH = PANEL_WIDTH * 2 + CELL * BOARD_WIDTH;
export const FIELD_HEIGHT = CELL * VISIBLE_ROWS;

const FONT = "Inter, system-ui, sans-serif";
const SHAKE_STRENGTH = 5;
const PARTICLE_LIFETIME = 0.6;

// ルールに関係しない見た目だけの状態
export type Effects = {
  // 消えた段の光（見える範囲での段の番号）
  lineFlashes: { row: number; age: number }[];
  lockFlash: { cells: Point[]; age: number } | null;
  particles: { x: number; y: number; vx: number; vy: number; color: string; age: number }[];
  popups: { text: string; accent: boolean; offset: number; age: number }[];
  shake: number;
};

export function createEffects(): Effects {
  return { lineFlashes: [], lockFlash: null, particles: [], popups: [], shake: 0 };
}

export function shake(effects: Effects) {
  effects.shake = SHAKE_DURATION;
}

const CLEAR_NAMES = ["", "", "DOUBLE", "TRIPLE", "TETRIS!"];

// 起きたことに合わせて演出を足す。state は固定する前の状態（消えた段の色を取るため）
export function addEffects(effects: Effects, events: BlockDropEvent[], before: BlockDropState) {
  const popups: { text: string; accent: boolean }[] = [];
  for (const event of events) {
    if (event.type === "lock") {
      effects.lockFlash = { cells: event.cells, age: 0 };
    } else if (event.type === "clear") {
      for (const row of event.rows) {
        const visibleRow = row - HIDDEN_ROWS;
        effects.lineFlashes.push({ row: visibleRow, age: 0 });
        for (let x = 0; x < BOARD_WIDTH; x++) {
          const type = before.board[row][x] ?? before.active?.type ?? "I";
          effects.particles.push({
            x: BOARD_X + (x + 0.5) * CELL,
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

// 盤面の段・列から描く位置（見えない段は描かない）
function cellPosition(x: number, y: number): { px: number; py: number } | null {
  const row = y - HIDDEN_ROWS;
  if (row < 0) return null;
  return { px: BOARD_X + x * CELL, py: row * CELL };
}

// HOLD・NEXT の小さなブロック。枠 (cx, cy) の中央に置く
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

function drawLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.fillStyle = COLORS.label;
  ctx.font = `800 11px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawValue(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 18px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawPanels(ctx: CanvasRenderingContext2D, state: BlockDropState) {
  const leftX = PANEL_WIDTH / 2;
  const rightX = BOARD_X + CELL * BOARD_WIDTH + PANEL_WIDTH / 2;
  const mini = CELL * 0.6;

  drawLabel(ctx, "HOLD", leftX, CELL * 0.7);
  if (state.hold) drawMiniPiece(ctx, state.hold, leftX, CELL * 2.2, mini, state.holdUsed);
  drawLabel(ctx, "LEVEL", leftX, CELL * 5);
  drawValue(ctx, String(state.level), leftX, CELL * 6);
  drawLabel(ctx, "LINES", leftX, CELL * 7.6);
  drawValue(ctx, String(state.lines), leftX, CELL * 8.6);

  drawLabel(ctx, "NEXT", rightX, CELL * 0.7);
  state.queue.slice(0, NEXT_COUNT).forEach((type, i) => {
    drawMiniPiece(ctx, type, rightX, CELL * (2.2 + i * 2.6), i === 0 ? mini : mini * 0.8, false);
  });
}

export function drawFrame(ctx: CanvasRenderingContext2D, width: number, state: BlockDropState, effects: Effects) {
  const scale = width / FIELD_WIDTH;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  if (effects.shake > 0) {
    const strength = SHAKE_STRENGTH * (effects.shake / SHAKE_DURATION);
    ctx.translate((Math.random() - 0.5) * strength * 2, (Math.random() - 0.5) * strength * 2);
  }

  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  drawPanels(ctx, state);

  // 盤面
  ctx.fillStyle = COLORS.board;
  ctx.beginPath();
  ctx.roundRect(BOARD_X, 0, CELL * BOARD_WIDTH, FIELD_HEIGHT, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x++) {
    ctx.moveTo(BOARD_X + x * CELL, 0);
    ctx.lineTo(BOARD_X + x * CELL, FIELD_HEIGHT);
  }
  for (let y = 1; y < VISIBLE_ROWS; y++) {
    ctx.moveTo(BOARD_X, y * CELL);
    ctx.lineTo(BOARD_X + BOARD_WIDTH * CELL, y * CELL);
  }
  ctx.stroke();

  // 固定されたブロック（ゲームオーバー後は灰色）
  state.board.forEach((row, y) =>
    row.forEach((type, x) => {
      const pos = type && cellPosition(x, y);
      if (pos) drawBlock(ctx, pos.px, pos.py, CELL, state.over ? COLORS.over : PIECE_COLORS[type]);
    }),
  );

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
    ctx.fillRect(BOARD_X, flash.row * CELL, CELL * BOARD_WIDTH, CELL);
    ctx.globalAlpha = 1;
  }
  for (const p of effects.particles) {
    ctx.globalAlpha = 1 - p.age / PARTICLE_LIFETIME;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;

  // 得点などの文字（盤面の中央から浮き上がる）
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const popup of effects.popups) {
    const t = popup.age / POPUP_LIFETIME;
    ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.font = `900 ${popup.accent ? 26 : 20}px ${FONT}`;
    const y = FIELD_HEIGHT * 0.4 + popup.offset * 30 - t * 30;
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.board;
    ctx.strokeText(popup.text, BOARD_X + (CELL * BOARD_WIDTH) / 2, y);
    ctx.fillStyle = popup.accent ? COLORS.popupAccent : COLORS.popup;
    ctx.fillText(popup.text, BOARD_X + (CELL * BOARD_WIDTH) / 2, y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
