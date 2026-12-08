// ミニゴルフの調整できる値。座標は論理座標（横 FIELD_WIDTH × 縦 FIELD_HEIGHT、y は下向き）

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;

// 1回に進める時間（秒）。速い玉が細い壁をすり抜けないよう細かくする
export const STEP = 1 / 480;

export const BALL_RADIUS = 5;
export const CUP_RADIUS = 8;
// カップの上をこの速さ（px/s）より遅く通ったら入る。速いとふちで曲がって抜ける
export const CUP_CAPTURE_SPEED = 300;
// 速すぎてカップの上を通るとき、中心へ引き寄せる強さ（ふちで曲がる）
export const CUP_PULL = 2600;

// 打つ強さ。引っぱった長さ（px、画面の論理座標）を MAX_DRAG で頭打ちにし、速さ MIN_SHOT_SPEED〜MAX_SHOT_SPEED にする
export const MAX_DRAG = 110;
export const MIN_DRAG = 8;
export const MAX_SHOT_SPEED = 720;

// 転がる玉の減速。一定の減速（px/s²）と、速さに比例する減速（1/s）
export const ROLL_DECEL = 120;
export const ROLL_DRAG = 0.55;
// この速さより遅くなったら止める（坂の上では止まらない）
export const STOP_SPEED = 6;

export const WALL_RESTITUTION = 0.72;
// 坂の加速（px/s²）。坂ごとの向きにかける
export const SLOPE_ACCEL = 260;

// 打ってから止まるまでの上限（秒）。坂でずっと揺れ続けるのを防ぐ
export const MAX_ROLL_SECONDS = 20;

// チャレンジ（ランキング）モード
export const CHALLENGE_START_SPARE = 5;
export const HOLE_IN_ONE_SPARE = 1;
export const HOLE_POINTS = 1000;
export const UNDER_PAR_POINTS = 300;
export const HOLE_IN_ONE_POINTS = 1000;
export const SPARE_FINISH_POINTS = 500;

// カップインのあと、次のホールへ進むまで（チャレンジ）・結果を出すまで（ミリ秒）
export const NEXT_HOLE_DELAY_MS = 1600;
export const GAME_OVER_DELAY_MS = 1400;

// エリアごとの色
export const AREA_THEMES = {
  grass: {
    name: "芝生",
    background: "#14532d",
    field: "#22c55e",
    fieldStripe: "#16a34a",
    wall: "#f5f5f4",
    wallShadow: "rgba(0, 0, 0, 0.25)",
    block: "#a8a29e",
  },
} as const;
export type AreaId = keyof typeof AREA_THEMES;

export const COLORS = {
  ball: "#ffffff",
  cup: "#0f172a",
  flag: "#ef4444",
  aim: "#fef08a",
  aimWeak: "#bbf7d0",
  slope: "rgba(255, 255, 255, 0.35)",
  slopeArea: "rgba(20, 83, 45, 0.22)",
};
