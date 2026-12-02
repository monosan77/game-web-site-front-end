// ルーレットの計算（React 非依存）。
// 角度は度。盤面は時計回りに rotation 度回っていて、針は真上にある。項目 i は、盤面の上から時計回りに [i, i+1) × (360 / 項目数) の範囲
import {
  EDGE_MARGIN,
  EXTRA_TURNS,
  MAX_ITEMS,
  MIN_TURNS,
  SEGMENT_COLORS,
} from "@/app/play/[slug]/_tools/roulette/constants";

// 1行に1項目。空行は除き、上限を超えた分は使わない
export function parseItems(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, MAX_ITEMS);
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

// 針が指している項目
export function indexAt(rotation: number, count: number): number {
  const angle = mod(-rotation, 360);
  return Math.min(count - 1, Math.floor(angle / (360 / count)));
}

// 当たりを決める（どの項目も同じ確率）
export function pickIndex(count: number, random: () => number = Math.random): number {
  return Math.min(count - 1, Math.floor(random() * count));
}

// 今の回転から、当たりの項目で止まる回転を決める。少なくとも MIN_TURNS 回は回し、止まる位置は項目の境目近くを避ける
export function targetRotation(
  current: number,
  index: number,
  count: number,
  random: () => number = Math.random,
): number {
  const segment = 360 / count;
  const pointAngle = (index + EDGE_MARGIN + (1 - EDGE_MARGIN * 2) * random()) * segment;
  const base = current + (MIN_TURNS + Math.floor(random() * (EXTRA_TURNS + 1))) * 360;
  return base + mod(-pointAngle - base, 360);
}

// 回転の進み方（最初は速く、最後はゆっくり止まる）
export function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

// 項目ごとの色。最後と最初が同じ色で隣り合わないようにする
export function segmentColors(count: number): string[] {
  const colors = Array.from({ length: count }, (_, i) => SEGMENT_COLORS[i % SEGMENT_COLORS.length]);
  if (count > 1 && colors[count - 1] === colors[0]) {
    colors[count - 1] = SEGMENT_COLORS[(count - 1 + 2) % SEGMENT_COLORS.length];
  }
  // 1つずらした結果、その前と同じ色になることはない（SEGMENT_COLORS が3色以上あるため）
  return colors;
}

export function truncateLabel(label: string, max: number): string {
  const chars = [...label];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : label;
}
