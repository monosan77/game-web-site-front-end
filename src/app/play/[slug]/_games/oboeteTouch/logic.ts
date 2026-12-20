// おぼえてタッチのルール（React に依存しない）
import {
  FIRST_LIT,
  GRID_STEPS,
  LIT_MAX,
  POINTS_PER_CELL2,
  SHOW_BASE_MS,
  SHOW_PER_CELL_MS,
} from "@/app/play/[slug]/_games/oboeteTouch/constants";

// 面（1から）で光るマスの数
export const litFor = (stage: number) => Math.min(LIT_MAX, FIRST_LIT + stage - 1);

// 光るマスの数からマス目の1辺
export const gridFor = (lit: number) => (GRID_STEPS.find((step) => lit <= step.maxLit) ?? GRID_STEPS.at(-1)!).size;

// 光らせておく時間（ms）
export const showMsFor = (lit: number) => SHOW_BASE_MS + SHOW_PER_CELL_MS * lit;

// クリアしたときの点
export const pointsFor = (lit: number) => lit * lit * POINTS_PER_CELL2;

// size × size のマスから lit 個を選ぶ（マスの番号の集合）
export function createPattern(size: number, lit: number, random: () => number = Math.random): number[] {
  const cells = Array.from({ length: size * size }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, lit).sort((a, b) => a - b);
}

// マスを押した結果。hit: 当たり（まだ残りあり）/ clear: 全部当てた / miss: 光っていないマス / ignore: もう当てたマス
export function judge(pattern: number[], found: number[], cell: number): "hit" | "clear" | "miss" | "ignore" {
  if (found.includes(cell)) return "ignore";
  if (!pattern.includes(cell)) return "miss";
  return found.length + 1 === pattern.length ? "clear" : "hit";
}
