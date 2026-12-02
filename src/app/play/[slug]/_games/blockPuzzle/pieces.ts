// ピースの形。回転はできないので、向きの違う形を別のピースとして並べる

export type Cell = { row: number; col: number };

export type Shape = {
  // 形ごとに一意（`<系統>-<向き>`）
  id: string;
  // 配色の番号（constants.ts の BLOCK_STYLES）
  color: number;
  cells: Cell[];
  rows: number;
  cols: number;
  // 配る重み。系統の重みを向きの数で割った値
  weight: number;
  // 大きいピース（序盤は出にくくする）
  large: boolean;
};

type ShapeFamily = {
  name: string;
  color: number;
  // 系統全体の出やすさ
  weight: number;
  large?: boolean;
  // 向きごとの形（# がブロック）
  patterns: string[][];
};

const FAMILIES: ShapeFamily[] = [
  { name: "dot", color: 0, weight: 5, patterns: [["#"]] },
  { name: "i2", color: 1, weight: 8, patterns: [["##"], ["#", "#"]] },
  { name: "i3", color: 2, weight: 8, patterns: [["###"], ["#", "#", "#"]] },
  { name: "i4", color: 3, weight: 7, patterns: [["####"], ["#", "#", "#", "#"]] },
  { name: "i5", color: 4, weight: 4, large: true, patterns: [["#####"], ["#", "#", "#", "#", "#"]] },
  { name: "o2", color: 5, weight: 8, patterns: [["##", "##"]] },
  { name: "o3", color: 6, weight: 3, large: true, patterns: [["###", "###", "###"]] },
  {
    name: "rect",
    color: 0,
    weight: 3,
    large: true,
    patterns: [
      ["###", "###"],
      ["##", "##", "##"],
    ],
  },
  {
    name: "corner3",
    color: 1,
    weight: 8,
    patterns: [
      ["##", "#."],
      ["##", ".#"],
      ["#.", "##"],
      [".#", "##"],
    ],
  },
  {
    name: "corner5",
    color: 2,
    weight: 4,
    large: true,
    patterns: [
      ["###", "#..", "#.."],
      ["###", "..#", "..#"],
      ["#..", "#..", "###"],
      ["..#", "..#", "###"],
    ],
  },
  {
    name: "l4",
    color: 3,
    weight: 8,
    patterns: [
      ["#.", "#.", "##"],
      [".#", ".#", "##"],
      ["##", "#.", "#."],
      ["##", ".#", ".#"],
      ["###", "#.."],
      ["###", "..#"],
      ["#..", "###"],
      ["..#", "###"],
    ],
  },
  {
    name: "t4",
    color: 5,
    weight: 6,
    patterns: [
      ["###", ".#."],
      [".#.", "###"],
      ["#.", "##", "#."],
      [".#", "##", ".#"],
    ],
  },
  {
    name: "s4",
    color: 6,
    weight: 5,
    patterns: [
      [".##", "##."],
      ["##.", ".##"],
      ["#.", "##", ".#"],
      [".#", "##", "#."],
    ],
  },
];

function parse(pattern: string[]): Cell[] {
  return pattern.flatMap((line, row) => [...line].flatMap((ch, col) => (ch === "#" ? [{ row, col }] : [])));
}

export const SHAPES: Shape[] = FAMILIES.flatMap((family) =>
  family.patterns.map((pattern, index) => ({
    id: `${family.name}-${index}`,
    color: family.color,
    cells: parse(pattern),
    rows: pattern.length,
    cols: pattern[0].length,
    weight: family.weight / family.patterns.length,
    large: family.large ?? false,
  })),
);
