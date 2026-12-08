// ミニゴルフのホール（オリジナル）。座標は論理座標（横 300 × 縦 450）
import type { AreaId } from "@/app/play/[slug]/_games/miniGolf/constants";

export type Point = { x: number; y: number };

// 長方形（左上 x, y と幅・高さ）
export type Rect = { x: number; y: number; w: number; h: number };

export type Slope = {
  area: Rect;
  // 下っていく向き（長さ 1 に直して使う）
  dx: number;
  dy: number;
};

export type Hole = {
  area: AreaId;
  par: number;
  tee: Point;
  cup: Point;
  // コースのふち（閉じた多角形。時計回りでも反時計回りでもよい）
  outline: Point[];
  // 中に置く障害物（閉じた多角形）
  blocks?: Point[][];
  // 細い壁（線）
  walls?: [number, number, number, number][];
  slopes?: Slope[];
};

const rect = (x1: number, y1: number, x2: number, y2: number): Point[] => [
  { x: x1, y: y1 },
  { x: x2, y: y1 },
  { x: x2, y: y2 },
  { x: x1, y: y2 },
];

const square = (cx: number, cy: number, half: number) => rect(cx - half, cy - half, cx + half, cy + half);

const points = (...xy: number[]): Point[] => {
  const list: Point[] = [];
  for (let i = 0; i < xy.length; i += 2) list.push({ x: xy[i], y: xy[i + 1] });
  return list;
};

export const HOLES: Hole[] = [
  // 1. まっすぐ: 打ち方に慣れる
  {
    area: "grass",
    par: 2,
    tee: { x: 150, y: 375 },
    cup: { x: 150, y: 85 },
    outline: rect(110, 40, 190, 410),
  },
  // 2. 角で曲がる: 壁に当てて跳ね返す
  {
    area: "grass",
    par: 2,
    tee: { x: 85, y: 375 },
    cup: { x: 215, y: 95 },
    outline: points(40, 410, 130, 410, 130, 150, 260, 150, 260, 40, 40, 40),
  },
  // 3. まんなかのブロックをよける
  {
    area: "grass",
    par: 2,
    tee: { x: 150, y: 375 },
    cup: { x: 150, y: 85 },
    outline: rect(50, 40, 250, 410),
    blocks: [rect(110, 200, 190, 245)],
  },
  // 4. ジグザグ
  {
    area: "grass",
    par: 3,
    tee: { x: 80, y: 370 },
    cup: { x: 80, y: 95 },
    outline: rect(40, 40, 260, 410),
    walls: [
      [40, 300, 190, 300],
      [110, 165, 260, 165],
    ],
  },
  // 5. 横に流れる坂
  {
    area: "grass",
    par: 2,
    tee: { x: 150, y: 375 },
    cup: { x: 150, y: 85 },
    outline: rect(60, 40, 240, 410),
    slopes: [{ area: { x: 60, y: 160, w: 180, h: 130 }, dx: 1, dy: 0 }],
  },
  // 6. 仕切りの向こう: 回り込む
  {
    area: "grass",
    par: 3,
    tee: { x: 95, y: 370 },
    cup: { x: 205, y: 90 },
    outline: rect(40, 40, 260, 410),
    walls: [[150, 40, 150, 300]],
  },
  // 7. 上り坂: 弱いと戻ってくる
  {
    area: "grass",
    par: 3,
    tee: { x: 150, y: 380 },
    cup: { x: 150, y: 80 },
    outline: rect(90, 40, 210, 410),
    slopes: [{ area: { x: 90, y: 130, w: 120, h: 170 }, dx: 0, dy: 1 }],
  },
  // 8. 杭の林
  {
    area: "grass",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 75 },
    outline: rect(40, 40, 260, 410),
    blocks: [
      square(90, 150, 8),
      square(150, 150, 8),
      square(210, 150, 8),
      square(120, 210, 8),
      square(180, 210, 8),
      square(90, 270, 8),
      square(150, 270, 8),
      square(210, 270, 8),
    ],
  },
  // 9. S字と、まんなかの横に流れる坂
  {
    area: "grass",
    par: 4,
    tee: { x: 220, y: 380 },
    cup: { x: 210, y: 95 },
    outline: rect(40, 40, 260, 410),
    walls: [
      [40, 280, 180, 280],
      [120, 170, 260, 170],
    ],
    slopes: [{ area: { x: 40, y: 170, w: 220, h: 110 }, dx: -1, dy: 0 }],
  },
  // 10. 芝生のしめくくり: ひし形のブロックと、カップへ寄せる坂
  {
    area: "grass",
    par: 3,
    tee: { x: 220, y: 380 },
    cup: { x: 90, y: 85 },
    outline: points(40, 410, 260, 410, 260, 250, 215, 210, 260, 170, 260, 40, 40, 40, 40, 250),
    blocks: [points(150, 200, 180, 230, 150, 260, 120, 230)],
    slopes: [{ area: { x: 150, y: 40, w: 110, h: 130 }, dx: -1, dy: 0 }],
  },
];
