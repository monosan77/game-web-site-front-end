// 盤面の上のカードの位置（px）。React 非依存
import { type Card, RANKS, SUITS } from "@/app/play/[slug]/_games/playingCards";
import {
  BOARD_ASPECT,
  CARD_ASPECT,
  FACE_DOWN_OFFSET,
  FACE_UP_OFFSET,
} from "@/app/play/[slug]/_games/solitaire/constants";
import { type Board, COLUMNS, type Source, type Target } from "@/app/play/[slug]/_games/solitaire/logic";

export type Layout = {
  width: number;
  height: number;
  pad: number;
  gap: number;
  cardW: number;
  cardH: number;
  // 場札の一番上の段の y
  tableauY: number;
};

export type Placement = {
  x: number;
  y: number;
  z: number;
  faceUp: boolean;
  // 持ち上げられるカードなら、動かすときの場所
  source: Source | null;
};

// 上の段の並び: 山札・めくった札・（空き）・組札4つ
export const STOCK_SLOT = 0;
export const WASTE_SLOT = 1;
export const FOUNDATION_SLOT = 3;

// 重なりの順番（大きいほど上）
const Z_STOCK = 0;
const Z_WASTE = 60;
const Z_FOUNDATION = 60;
const Z_TABLEAU = 200;

export function computeLayout(width: number): Layout {
  const pad = width * 0.025;
  const gap = width * 0.015;
  const cardW = (width - pad * 2 - gap * (COLUMNS - 1)) / COLUMNS;
  const cardH = cardW * CARD_ASPECT;
  return { width, height: width * BOARD_ASPECT, pad, gap, cardW, cardH, tableauY: pad + cardH + gap * 2.5 };
}

export function slotX(layout: Layout, slot: number): number {
  return layout.pad + slot * (layout.cardW + layout.gap);
}

// 列の表のカードのずらし幅。盤面の下にはみ出すときは詰める
function upOffset(layout: Layout, downCount: number, upCount: number): number {
  const normal = layout.cardH * FACE_UP_OFFSET;
  if (upCount <= 1) return normal;
  const room =
    layout.height - layout.pad - layout.tableauY - layout.cardH - downCount * layout.cardH * FACE_DOWN_OFFSET;
  return Math.max(layout.cardH * 0.14, Math.min(normal, room / (upCount - 1)));
}

export function placeCards(board: Board, layout: Layout): Map<Card, Placement> {
  const placements = new Map<Card, Placement>();
  const top = layout.pad;

  board.stock.forEach((card, i) => {
    placements.set(card, { x: slotX(layout, STOCK_SLOT), y: top, z: Z_STOCK + i, faceUp: false, source: null });
  });
  board.waste.forEach((card, i) => {
    const isTop = i === board.waste.length - 1;
    placements.set(card, {
      x: slotX(layout, WASTE_SLOT),
      y: top,
      z: Z_WASTE + i,
      faceUp: true,
      source: isTop ? { kind: "waste" } : null,
    });
  });
  board.foundations.forEach((count, suit) => {
    for (let rank = 1; rank <= count; rank++) {
      placements.set(suit * RANKS + rank - 1, {
        x: slotX(layout, FOUNDATION_SLOT + suit),
        y: top,
        z: Z_FOUNDATION + rank,
        faceUp: true,
        source: rank === count ? { kind: "foundation", suit } : null,
      });
    }
  });
  board.tableau.forEach((column, col) => {
    const x = slotX(layout, col);
    let y = layout.tableauY;
    column.down.forEach((card, i) => {
      placements.set(card, { x, y, z: Z_TABLEAU + i, faceUp: false, source: null });
      y += layout.cardH * FACE_DOWN_OFFSET;
    });
    const offset = upOffset(layout, column.down.length, column.up.length);
    column.up.forEach((card, index) => {
      placements.set(card, {
        x,
        y,
        z: Z_TABLEAU + column.down.length + index,
        faceUp: true,
        source: { kind: "tableau", col, index },
      });
      y += offset;
    });
  });
  return placements;
}

// 運んだカード（一番上のカードの中心）を離した場所に置く先。上の段なら組札、下なら場札の列
export function dropTarget(layout: Layout, centerX: number, centerY: number): Target | null {
  const pitch = layout.cardW + layout.gap;
  const col = Math.min(COLUMNS - 1, Math.max(0, Math.floor((centerX - layout.pad + layout.gap / 2) / pitch)));
  if (centerY < layout.tableauY - layout.gap) {
    return col >= FOUNDATION_SLOT - 1 && col < FOUNDATION_SLOT + SUITS.length ? { kind: "foundation" } : null;
  }
  return { kind: "tableau", col };
}
