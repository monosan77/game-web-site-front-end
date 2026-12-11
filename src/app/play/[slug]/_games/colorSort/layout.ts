// ビンの並べ方（描画とタップの判定で共通）。座標はゲームの論理座標（300×400）
import { CAPACITY, FIELD_WIDTH } from "@/app/play/[slug]/_games/colorSort/constants";

// 色1つ分の高さ・ビンの幅（px）
export const UNIT = 26;
export const BOTTLE_WIDTH = 36;
// ビンの口から一番上の色までのすき間
export const NECK = 16;
export const BOTTLE_HEIGHT = UNIT * CAPACITY + NECK;
// 1段に並べるビンの数の上限（超えたら2段の棚にする）
const MAX_PER_ROW = 6;
// 棚の板の上の面の高さ（1段・2段）
const ONE_ROW_SHELF = 310;
const TWO_ROW_SHELVES = [222, 372];

export type Slot = { x: number; bottom: number };

export function shelvesOf(count: number): number[] {
  return count <= MAX_PER_ROW ? [ONE_ROW_SHELF] : TWO_ROW_SHELVES;
}

// 各ビンの、底の真ん中の位置
export function layoutBottles(count: number): Slot[] {
  const shelves = shelvesOf(count);
  const perRow = Math.ceil(count / shelves.length);
  const slots: Slot[] = [];
  shelves.forEach((bottom, row) => {
    const inRow = Math.min(perRow, count - row * perRow);
    const gap = FIELD_WIDTH / perRow;
    // 下の段が1本少ないときは、真ん中に寄せる
    const offset = (FIELD_WIDTH - gap * inRow) / 2;
    for (let i = 0; i < inRow; i++) slots.push({ x: offset + gap * (i + 0.5), bottom });
  });
  return slots;
}

// (x, y) にあるビンの番号（なければ null）。ビンの周りも少し広めに当たりにする
export function hitBottle(count: number, x: number, y: number): number | null {
  const slots = layoutBottles(count);
  const gap = FIELD_WIDTH / Math.ceil(count / shelvesOf(count).length);
  const half = Math.min(gap / 2, BOTTLE_WIDTH / 2 + 10);
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (Math.abs(x - slot.x) <= half && y >= slot.bottom - BOTTLE_HEIGHT - 28 && y <= slot.bottom + 14) return i;
  }
  return null;
}
