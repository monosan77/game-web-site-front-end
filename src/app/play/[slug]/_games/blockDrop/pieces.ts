// ブロックの形と回転（一般的な落ち物パズルの回転ルール「SRS」に合わせる）

export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
// 0: 出現時 / 1: 右に90度 / 2: 180度 / 3: 左に90度
export type Rotation = 0 | 1 | 2 | 3;
export type Point = { x: number; y: number };

export const PIECE_TYPES: PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

// 出現時の形（# がブロック）。回転は、この枠の中で時計回りに回す
const SPAWN_SHAPES: Record<PieceType, string[]> = {
  I: ["....", "####", "....", "...."],
  O: [".##.", ".##.", "....", "...."],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

function parse(rows: string[]): Point[] {
  return rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === "#" ? [{ x, y }] : [])));
}

function rotateClockwise(points: Point[], size: number): Point[] {
  return points.map(({ x, y }) => ({ x: size - 1 - y, y: x }));
}

// 種類ごと・回転ごとのブロックの位置（枠の左上からの相対位置）
export const SHAPES: Record<PieceType, Point[][]> = Object.fromEntries(
  PIECE_TYPES.map((type) => {
    const base = parse(SPAWN_SHAPES[type]);
    // O は回しても形も位置も変わらない
    if (type === "O") {
      return [type, [base, base, base, base]];
    }
    const size = SPAWN_SHAPES[type].length;
    const rotations = [base];
    for (let i = 1; i < 4; i++) {
      rotations.push(rotateClockwise(rotations[i - 1], size));
    }
    return [type, rotations];
  }),
) as Record<PieceType, Point[][]>;

// 壁蹴り: 回した先が壁やブロックに重なるとき、順に試すずらし方（x は右、y は下が正）。
// SRS の表は y が上向きなので、符号を反転して書いている
type KickTable = Record<string, Point[]>;

function kicks(list: [number, number][]): Point[] {
  return list.map(([x, y]) => ({ x, y: -y }));
}

const JLSTZ_KICKS: KickTable = {
  "0>1": kicks([
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ]),
  "1>0": kicks([
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ]),
  "1>2": kicks([
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ]),
  "2>1": kicks([
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ]),
  "2>3": kicks([
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ]),
  "3>2": kicks([
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ]),
  "3>0": kicks([
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ]),
  "0>3": kicks([
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ]),
};

const I_KICKS: KickTable = {
  "0>1": kicks([
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ]),
  "1>0": kicks([
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ]),
  "1>2": kicks([
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ]),
  "2>1": kicks([
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ]),
  "2>3": kicks([
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ]),
  "3>2": kicks([
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ]),
  "3>0": kicks([
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ]),
  "0>3": kicks([
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ]),
};

const NO_KICK = [{ x: 0, y: 0 }];

export function kickOffsets(type: PieceType, from: Rotation, to: Rotation): Point[] {
  if (type === "O") return NO_KICK;
  return (type === "I" ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`];
}
