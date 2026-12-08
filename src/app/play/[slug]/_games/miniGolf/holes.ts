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

// 床の場所（長方形。round なら、その長方形に収まる楕円）
export type Zone = Rect & { round?: boolean };

// 行ったり来たりするブロック。block の位置から (dx, dy) の幅で、period 秒ごとに1往復する
export type Mover = { block: Point[]; dx: number; dy: number; period: number; phase?: number };

// 回るバー。中心 (x, y) から長さ length の腕が arms 本（2 で1本の棒）、speed（rad/s。負で逆回り）で回る
export type Spinner = { x: number; y: number; length: number; arms: number; speed: number; angle?: number };

// 当たると強くはじく丸
export type Bumper = { x: number; y: number; r: number };

// 入口（from）に入ると、出口（to）から同じ向き・速さで出てくる（一方通行）
export type Warp = { from: Point; to: Point };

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
  // 砂（すぐ遅くなる）・水（入ると1打足して、打った場所に戻る）・氷（すべる）
  sand?: Zone[];
  water?: Zone[];
  ice?: Zone[];
  movers?: Mover[];
  spinners?: Spinner[];
  bumpers?: Bumper[];
  warps?: Warp[];
  // 初めて出てくる仕掛けの説明（打つ前に台の上に出す）
  tip?: string;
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

  // ---- 砂漠 ----
  // 11. 砂: すぐ遅くなる
  {
    area: "desert",
    par: 3,
    tee: { x: 150, y: 380 },
    cup: { x: 150, y: 90 },
    outline: rect(60, 40, 240, 410),
    sand: [{ x: 95, y: 175, w: 110, h: 80, round: true }],
    tip: "砂の上では、玉がすぐ遅くなる",
  },
  // 12. カップを守る砂
  {
    area: "desert",
    par: 3,
    tee: { x: 95, y: 380 },
    cup: { x: 205, y: 105 },
    outline: points(40, 410, 150, 410, 150, 200, 260, 200, 260, 40, 40, 40),
    sand: [
      { x: 40, y: 40, w: 90, h: 90, round: true },
      { x: 165, y: 140, w: 90, h: 50, round: true },
    ],
  },
  // 13. 池: 入ると1打足して戻る
  {
    area: "desert",
    par: 2,
    tee: { x: 150, y: 380 },
    cup: { x: 150, y: 85 },
    outline: rect(50, 40, 250, 410),
    water: [{ x: 95, y: 185, w: 110, h: 80, round: true }],
    tip: "水に入ると1打足して、打った場所に戻る",
  },
  // 14. 細い橋
  {
    area: "desert",
    par: 3,
    tee: { x: 110, y: 380 },
    cup: { x: 110, y: 90 },
    outline: rect(40, 40, 260, 410),
    water: [
      { x: 40, y: 210, w: 140, h: 40 },
      { x: 220, y: 210, w: 40, h: 40 },
    ],
  },
  // 15. 角に砂、内側に池
  {
    area: "desert",
    par: 4,
    tee: { x: 210, y: 375 },
    cup: { x: 85, y: 95 },
    outline: points(160, 410, 260, 410, 260, 40, 40, 40, 40, 150, 160, 150),
    sand: [{ x: 195, y: 40, w: 65, h: 65, round: true }],
    water: [{ x: 120, y: 112, w: 40, h: 38 }],
  },
  // 16. 動くブロック
  {
    area: "desert",
    par: 3,
    tee: { x: 150, y: 380 },
    cup: { x: 150, y: 85 },
    outline: rect(60, 40, 240, 410),
    movers: [{ block: rect(115, 215, 185, 235), dx: 35, dy: 0, period: 3 }],
    tip: "動くブロックは、すき間を見て打とう",
  },
  // 17. 2つの動くブロック
  {
    area: "desert",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 80 },
    outline: rect(60, 40, 240, 410),
    movers: [
      { block: rect(100, 292, 180, 306), dx: 22, dy: 0, period: 2.6 },
      { block: rect(120, 164, 200, 178), dx: 22, dy: 0, period: 3.4, phase: 0.5 },
    ],
    sand: [{ x: 70, y: 210, w: 60, h: 45, round: true }],
  },
  // 18. 橋の前を行き来するブロック
  {
    area: "desert",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 90 },
    outline: rect(40, 40, 260, 410),
    water: [
      { x: 40, y: 230, w: 90, h: 40 },
      { x: 170, y: 230, w: 90, h: 40 },
    ],
    movers: [{ block: rect(135, 196, 165, 212), dx: 40, dy: 0, period: 2.4 }],
  },
  // 19. ジグザグの砂と、上下するブロック
  {
    area: "desert",
    par: 4,
    tee: { x: 80, y: 370 },
    cup: { x: 210, y: 100 },
    outline: rect(40, 40, 260, 410),
    walls: [
      [40, 300, 190, 300],
      [110, 170, 260, 170],
    ],
    sand: [{ x: 40, y: 180, w: 55, h: 110, round: true }],
    movers: [{ block: rect(140, 80, 156, 130), dx: 0, dy: 20, period: 3 }],
  },
  // 20. 砂漠のしめくくり: 池にはさまれた通り道
  {
    area: "desert",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 80 },
    outline: rect(40, 40, 260, 410),
    water: [
      { x: 40, y: 140, w: 80, h: 60 },
      { x: 180, y: 140, w: 80, h: 60 },
    ],
    movers: [{ block: rect(135, 162, 165, 178), dx: 20, dy: 0, period: 2.8 }],
    sand: [{ x: 90, y: 250, w: 120, h: 60, round: true }],
  },
  // ---- 氷 ----
  // 21. 氷: よくすべる
  {
    area: "ice",
    par: 2,
    tee: { x: 150, y: 380 },
    cup: { x: 150, y: 130 },
    outline: rect(100, 40, 200, 410),
    ice: [{ x: 100, y: 40, w: 100, h: 370 }],
    tip: "氷の上はよくすべる。弱めに打とう",
  },
  // 22. 氷の通路から、角を曲がる
  {
    area: "ice",
    par: 3,
    tee: { x: 85, y: 375 },
    cup: { x: 215, y: 95 },
    outline: points(40, 410, 130, 410, 130, 150, 260, 150, 260, 40, 40, 40),
    ice: [{ x: 40, y: 150, w: 90, h: 260 }],
  },
  // 23. バンパー
  {
    area: "ice",
    par: 2,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 85 },
    outline: rect(50, 40, 250, 410),
    bumpers: [
      { x: 150, y: 235, r: 16 },
      { x: 105, y: 180, r: 14 },
      { x: 195, y: 180, r: 14 },
    ],
    tip: "バンパーに当たると、強くはじかれる",
  },
  // 24. 回るバー
  {
    area: "ice",
    par: 2,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 85 },
    outline: rect(70, 40, 230, 410),
    spinners: [{ x: 150, y: 230, length: 52, arms: 2, speed: 1.4 }],
    tip: "回るバーに当たると、はじかれる",
  },
  // 25. ワープ
  {
    area: "ice",
    par: 2,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 85 },
    outline: rect(40, 40, 260, 410),
    walls: [[40, 220, 260, 220]],
    warps: [{ from: { x: 150, y: 300 }, to: { x: 150, y: 175 } }],
    tip: "うずまきに入ると、同じ色の輪から出てくる",
  },
  // 26. 氷の上の回るバー
  {
    area: "ice",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 75 },
    outline: rect(60, 40, 240, 410),
    ice: [{ x: 60, y: 40, w: 180, h: 370 }],
    spinners: [
      { x: 150, y: 285, length: 45, arms: 4, speed: 1.2 },
      { x: 150, y: 160, length: 45, arms: 2, speed: -1.6 },
    ],
  },
  // 27. バンパーの林
  {
    area: "ice",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 75 },
    outline: rect(40, 40, 260, 410),
    bumpers: [
      { x: 100, y: 170, r: 12 },
      { x: 200, y: 170, r: 12 },
      { x: 150, y: 220, r: 14 },
      { x: 100, y: 270, r: 12 },
      { x: 200, y: 270, r: 12 },
    ],
  },
  // 28. どちらのワープ？
  {
    area: "ice",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 90, y: 90 },
    outline: rect(40, 40, 260, 410),
    walls: [[40, 230, 260, 230]],
    ice: [{ x: 40, y: 40, w: 220, h: 190 }],
    warps: [
      { from: { x: 90, y: 320 }, to: { x: 215, y: 195 } },
      { from: { x: 210, y: 320 }, to: { x: 90, y: 195 } },
    ],
  },
  // 29. 池をよけて、回るバーの先へ
  {
    area: "ice",
    par: 3,
    tee: { x: 150, y: 385 },
    cup: { x: 150, y: 75 },
    outline: rect(50, 40, 250, 410),
    ice: [{ x: 50, y: 230, w: 200, h: 180 }],
    water: [{ x: 110, y: 255, w: 80, h: 60, round: true }],
    spinners: [{ x: 150, y: 150, length: 50, arms: 2, speed: 1.8 }],
  },
  // 30. しめくくり: 氷・バンパー・ワープ・回るバー
  {
    area: "ice",
    par: 4,
    tee: { x: 220, y: 385 },
    cup: { x: 215, y: 85 },
    outline: rect(40, 40, 260, 410),
    walls: [[40, 250, 200, 250]],
    ice: [{ x: 40, y: 250, w: 220, h: 160 }],
    bumpers: [{ x: 130, y: 320, r: 14 }],
    spinners: [{ x: 140, y: 150, length: 40, arms: 4, speed: 1.3 }],
    water: [{ x: 40, y: 40, w: 60, h: 60, round: true }],
    warps: [{ from: { x: 70, y: 300 }, to: { x: 70, y: 200 } }],
  },
];
