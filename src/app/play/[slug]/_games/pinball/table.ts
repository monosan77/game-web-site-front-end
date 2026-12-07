// ピンボールの台の配置（オリジナル）。壁は線の集まり、バンパーは円、的・レーンは位置で持つ
import type { Segment } from "@/app/play/[slug]/_games/circlePhysics";
import { FIELD_HEIGHT, FIELD_WIDTH, FLIPPER_THICKNESS } from "@/app/play/[slug]/_games/pinball/constants";

// 打ち出しレーンの左の壁の x と、玉を置く位置
export const LANE_LEFT = 272;
export const PLUNGER_X = 286;
export const PLUNGER_Y = 428;

// フリッパーの根元
export const LEFT_PIVOT = { x: 82, y: 398 };
export const RIGHT_PIVOT = { x: 190, y: 398 };

// 弧を線でつなぐ（中心 cx, cy・半径 r・start〜end の角度）
function arc(cx: number, cy: number, r: number, start: number, end: number, parts: number): Segment[] {
  const segments: Segment[] = [];
  for (let i = 0; i < parts; i++) {
    const a1 = start + ((end - start) * i) / parts;
    const a2 = start + ((end - start) * (i + 1)) / parts;
    segments.push({
      x1: cx + Math.cos(a1) * r,
      y1: cy + Math.sin(a1) * r,
      x2: cx + Math.cos(a2) * r,
      y2: cy + Math.sin(a2) * r,
    });
  }
  return segments;
}

const line = (x1: number, y1: number, x2: number, y2: number): Segment => ({ x1, y1, x2, y2 });

// 外側の壁と、レーンの仕切り・フリッパーへ導く坂
export const WALLS: Segment[] = [
  // 左の壁と、左上の丸い角
  line(0, 330, 0, 80),
  ...arc(80, 80, 80, Math.PI, Math.PI * 1.5, 8),
  // 上の壁と、右上の丸い角（打ち出した玉を左へ曲げる）
  line(80, 0, 220, 0),
  ...arc(220, 80, 80, Math.PI * 1.5, Math.PI * 2, 8),
  // 右の壁（打ち出しレーンの外側）
  line(FIELD_WIDTH, 80, FIELD_WIDTH, FIELD_HEIGHT),
  // 打ち出しレーンの仕切り
  line(LANE_LEFT, 120, LANE_LEFT, FIELD_HEIGHT),
  // 打ち出しレーンの床（プランジャー）
  line(LANE_LEFT, PLUNGER_Y + 7, FIELD_WIDTH, PLUNGER_Y + 7),
  // フリッパーへ導く坂。フリッパーの根元の上の面につなぐ（根元の丸みに玉が引っかからないように）
  line(0, 330, LEFT_PIVOT.x - 2, LEFT_PIVOT.y - FLIPPER_THICKNESS - 1),
  line(LANE_LEFT, 330, RIGHT_PIVOT.x + 2, RIGHT_PIVOT.y - FLIPPER_THICKNESS - 1),
  // 上のレーンの仕切り（短い柱）
  line(108, 36, 108, 66),
  line(162, 36, 162, 66),
];

// バンパー（丸い、はじくもの）
export const BUMPERS = [
  { x: 92, y: 150, r: 17 },
  { x: 178, y: 150, r: 17 },
  { x: 135, y: 208, r: 17 },
];

// スリングショット（三角）。kick の辺に当たると、はじかれる。ほかの辺はただの壁
export type Sling = { kick: Segment; edges: Segment[] };
function sling(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): Sling {
  return { kick: line(ax, ay, cx, cy), edges: [line(ax, ay, bx, by), line(bx, by, cx, cy)] };
}
export const SLINGS: Sling[] = [
  sling(30, 282, 30, 322, 64, 346),
  sling(LANE_LEFT - 30, 282, LANE_LEFT - 30, 322, LANE_LEFT - 64, 346),
];

// 上のレーン（通ると点灯する場所）
export const LANE_RADIUS = 9;
export const LANES = [
  { x: 81, y: 52 },
  { x: 135, y: 52 },
  { x: 189, y: 52 },
];

// ドロップターゲット（左の壁ぞいに縦に並ぶ倒れる的）。右を向いている
// 壁に近づけて置く（玉が的と壁の間に入ると、外へ押し出されてしまうため）
export const TARGET_X = 3;
export const TARGETS: Segment[] = [0, 1, 2, 3].map((i) => line(TARGET_X, 168 + i * 22, TARGET_X, 184 + i * 22));

// 穴（キックアウトホール）。右の壁ぞい、倒れる的の反対側。
// 玉の中心が r の内側に入ると吸い込む（見た目の大きさは drawR。かすっただけでは入らない）。
// r を大きくすると入りやすくなる（9 だとほぼ10秒に1回入り、マルチボールばかりになった）
export const HOLE = { x: 252, y: 205, r: 5, drawR: 9 };

// スピナー（回る板）。左の壁ぞいの通り道を横切る。玉の中心がこの線を横切ると回る
export const SPINNER = { x1: 2, x2: 34, y: 110 };

// アイテムが出る場所の候補。壁・バンパー・穴などから玉2つ分以上離し、フリッパーのすぐ上は避ける
export const ITEM_SPOTS = [
  { x: 135, y: 120 },
  { x: 64, y: 96 },
  { x: 208, y: 92 },
  { x: 60, y: 228 },
  { x: 212, y: 240 },
  { x: 135, y: 268 },
];
