// ステージごとのマップ（障害物の配置）。盤面のマス数を受け取り、障害物のマスを返す
import type { Point } from "@/app/play/[slug]/_games/snake/logic";

export type StageDefinition = {
  name: string;
  obstacles: (size: number) => Point[];
};

function horizontal(y: number, fromX: number, toX: number): Point[] {
  return Array.from({ length: toX - fromX + 1 }, (_, i) => ({ x: fromX + i, y }));
}

function vertical(x: number, fromY: number, toY: number): Point[] {
  return Array.from({ length: toY - fromY + 1 }, (_, i) => ({ x, y: fromY + i }));
}

// 上下左右を反転して4か所に置く
function mirrored(points: Point[], size: number): Point[] {
  const last = size - 1;
  return points.flatMap((p) => [
    p,
    { x: last - p.x, y: p.y },
    { x: p.x, y: last - p.y },
    { x: last - p.x, y: last - p.y },
  ]);
}

// 2周目以降は先頭（障害物なし）を飛ばして繰り返す
export const STAGES: StageDefinition[] = [
  { name: "ひろば", obstacles: () => [] },
  {
    name: "よすみ",
    // 四隅の L 字
    obstacles: (size) => mirrored([...horizontal(4, 4, 7), ...vertical(4, 5, 7)], size),
  },
  {
    name: "じゅうじ",
    // 中央の太さ2マスの十字（真ん中の 4×4 は通り抜けられる）。マス数が偶数でも上下左右対称になる
    obstacles: (size) => {
      const mid = Math.floor(size / 2);
      const near = { from: 5, to: mid - 3 };
      const far = { from: size - mid + 2, to: size - 6 };
      return [mid - 1, mid].flatMap((line) => [
        ...horizontal(line, near.from, near.to),
        ...horizontal(line, far.from, far.to),
        ...vertical(line, near.from, near.to),
        ...vertical(line, far.from, far.to),
      ]);
    },
  },
  {
    name: "にほんばし",
    // 上下2本の横線
    obstacles: (size) => [...horizontal(6, 4, size - 5), ...horizontal(size - 7, 4, size - 5)],
  },
  {
    name: "かこい",
    // 四辺の真ん中が開いた囲い
    obstacles: (size) => {
      const from = 4;
      const to = size - 5;
      const mid = Math.floor(size / 2);
      // 各辺の真ん中の4マスを開ける
      const isGap = (n: number) => n >= mid - 2 && n <= mid + 1;
      const sides = [...horizontal(from, from, to), ...horizontal(to, from, to)].filter((p) => !isGap(p.x));
      const ends = [...vertical(from, from + 1, to - 1), ...vertical(to, from + 1, to - 1)].filter((p) => !isGap(p.y));
      return [...sides, ...ends];
    },
  },
];
