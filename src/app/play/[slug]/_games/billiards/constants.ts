// ビリヤードの調整用の値。座標は台のプレイ面（クッションの内側）の左上を原点にした論理座標（px）

// プレイ面の大きさ（縦長。本物の台と同じ 1:2）
export const TABLE_WIDTH = 300;
export const TABLE_HEIGHT = 600;
// 木の枠（レール）の太さ。描くときにプレイ面のまわりに足す
export const RAIL = 24;
export const FIELD_WIDTH = TABLE_WIDTH + RAIL * 2;
export const FIELD_HEIGHT = TABLE_HEIGHT + RAIL * 2;

// 玉の半径（本物の比より少し大きくして、スマホでも狙いやすくする）
export const BALL_RADIUS = 9;
// ポケットの口の幅（玉の直径に対する倍率）。角と、長い辺の真ん中
export const CORNER_MOUTH = 2.1;
export const SIDE_MOUTH = 2.2;
// 玉の中心がポケットの中心からこの距離（玉の半径の倍率）に入ったら落ちる
export const POCKET_CAPTURE = 1.55;
// ラックが進むごとにポケットを小さくする割合と、その下限（上手な人がいつまでも終わらないように）
export const POCKET_SHRINK_PER_RACK = 0.03;
export const MIN_POCKET_SCALE = 0.8;

// 物理。時間はいつもこの幅で進める（端末で動きが変わらないように）
export const STEP = 1 / 480;
// 転がりの摩擦による減速（px/s²）と、速さに比例した減速（1秒あたりの割合）
export const ROLL_DECEL = 150;
export const ROLL_DRAG = 0.25;
// これより遅くなったら止める（px/s）
export const STOP_SPEED = 4;
// 玉どうし・クッションの跳ね返りの強さ
export const BALL_RESTITUTION = 0.95;
export const CUSHION_RESTITUTION = 0.72;
export const CUSHION_FRICTION = 0.12;

// 打つ強さ（手玉の速さ px/s）の最小と最大
export const MIN_SHOT_SPEED = 120;
export const MAX_SHOT_SPEED = 1500;

// 手玉を置く位置（ヘッドスポット）と、的玉の三角形の先頭の位置（フットスポット）
export const HEAD_SPOT = { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT * 0.75 };
export const FOOT_SPOT = { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT * 0.25 };

// 点数
export const BALL_POINTS = 100;
// 続けて落とせた打数による倍率の上限
export const MAX_MULTIPLIER = 5;
// ラッククリアのボーナス（× 何ラック目か）
export const RACK_BONUS = 1000;
// 持ち打数。打つたびに1つ減り、0 になったら終わり
export const SHOTS = 30;
// ファウル（手玉を落とす・どの玉にも当てられない）のとき、さらに減る打数
export const FOUL_PENALTY = 1;

// 狙いの予測線で、当たったあとの向きを描く長さ
export const GUIDE_LENGTH = 70;
// PC の ← → キーで狙いを回す速さ（ラジアン/秒）。Shift を押している間は 1/5
export const AIM_TURN_SPEED = 0.6;

// 結果を出すまで
export const GAME_OVER_DELAY_MS = 1400;

// 玉の色（1〜8 は無地、9〜15 は白帯。9〜15 は 1〜7 と同じ色）
export const BALL_COLORS = [
  "#facc15", // 1 黄
  "#2563eb", // 2 青
  "#dc2626", // 3 赤
  "#7c3aed", // 4 紫
  "#f97316", // 5 オレンジ
  "#16a34a", // 6 緑
  "#9f1239", // 7 えんじ
  "#111827", // 8 黒
];

export const COLORS = {
  cloth: "#0f7a4a",
  clothLight: "#16935a",
  clothDark: "#0a5c37",
  cushion: "#0b6b40",
  rail: "#7c3f1d",
  railLight: "#a35a2c",
  railDark: "#4a230f",
  diamond: "#f5e6c8",
  pocket: "#0b0b0b",
  cue: "#f8fafc",
  guide: "rgba(255,255,255,0.85)",
  guideFaint: "rgba(255,255,255,0.4)",
};
