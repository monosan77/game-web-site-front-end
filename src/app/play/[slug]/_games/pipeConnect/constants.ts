// パイプつなぎの調整用の値

// 盤面のマスの数
export const ROWS = 7;
export const COLS = 7;

// 入口から出口までの「答えの道」の長さ（マス）。この範囲になるまで作り直す
export const PATH_MIN = 10;
export const PATH_MAX = 22;

// 答えの道でないマスに置く管の出やすさ（合計 1）
export const KIND_WEIGHTS = { straight: 0.36, corner: 0.5, cross: 0.14 } as const;

// 水が出るまでの時間（秒）。1面は COUNTDOWN_FIRST、面ごとに COUNTDOWN_STEP ずつ減らし、COUNTDOWN_MIN で止める
export const COUNTDOWN_FIRST = 15;
export const COUNTDOWN_STEP = 1;
export const COUNTDOWN_MIN = 8;
// 残りこの秒数から、毎秒音を鳴らす
export const COUNTDOWN_WARNING = 3;

// 水が1マスを満たす時間（ms）。1面は FLOW_FIRST_MS、面ごとに FLOW_RATE 倍にし、FLOW_MIN_MS で止める
export const FLOW_FIRST_MS = 1600;
export const FLOW_RATE = 0.9;
export const FLOW_MIN_MS = 500;
// 早送りのとき、水が1マスを満たす時間（ms）
export const FAST_FLOW_MS = 90;

// 点数: 水が通った管 1マス POINTS_PER_PIPE、十字を2回目に通ると CROSS_BONUS を足す、出口に届くと CLEAR_BONUS × 面の数
export const POINTS_PER_PIPE = 10;
export const CROSS_BONUS = 50;
export const CLEAR_BONUS = 500;

// 演出の時間（ms）
// 面をクリアしてから次の面を出すまで
export const CLEAR_DELAY_MS = 1800;
// 水が漏れてから結果を出すまで
export const GAME_OVER_DELAY_MS = 1800;

// 盤面の色
export const COLORS = {
  water: "#38bdf8",
  waterGlow: "#7dd3fc",
  pipeOuter: "#334155",
  pipeInner: "#94a3b8",
  pipeShine: "#e2e8f0",
  inlet: "#0ea5e9",
  outlet: "#10b981",
  leak: "#f43f5e",
} as const;
