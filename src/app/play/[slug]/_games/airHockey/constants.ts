// 台の大きさ（ゲームの論理座標。横 2 : 縦 3）。あなたは下側、CPU は上側
export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;
// ゴールの幅（上下の辺の真ん中）
export const GOAL_WIDTH = 100;

export const PUCK_RADIUS = 13;
export const MALLET_RADIUS = 23;

// パックの速さの上限と、だんだん遅くなる強さ（1秒あたりの減り方。大きいほど早く止まる）
export const PUCK_MAX_SPEED = 900;
export const PUCK_FRICTION = 0.3;
// 壁・マレットに当たったときの跳ね返り（1 で速さそのまま）
export const WALL_BOUNCE = 0.9;
export const MALLET_BOUNCE = 0.95;

// あなたのマレットの速さの上限（px/s。指を一瞬で動かしてワープさせ、強く打てないようにする）
export const PLAYER_MALLET_SPEED = 1300;
// 指で動かすとき、マレットを指より上に出す距離（論理座標。指で隠れないように）
export const TOUCH_OFFSET = 28;

// 何点先取で1試合か
export const GOALS_TO_WIN = 5;

// 得点: ゴールを決めたとき「この値 × 何戦目か」、勝ったとき「この値 × 何戦目か」
export const GOAL_POINTS_PER_MATCH = 100;
export const WIN_POINTS_PER_MATCH = 1000;

// ゴールが決まってから、パックを置いて再開するまで（秒）
export const GOAL_PAUSE = 1.2;
// 決着してから、勝ち負けの表示を出すまで（ms）
export const MATCH_END_DELAY_MS = 900;
// 負けてから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1800;

// 1フレームの経過時間の上限（秒。タブから戻ったときにまとめて進まないように）
export const MAX_FRAME_DELTA = 0.05;
// 当たり判定を細かく分けるとき、1回に動いてよい距離（論理座標。すり抜けを防ぐ）
export const MAX_STEP_DISTANCE = 4;

// 色（Tailwind の色の値）
export const COLORS = {
  table: "#f8fafc", // slate-50
  tableEdge: "#cbd5e1", // slate-300
  line: "#e2e8f0", // slate-200
  centerLine: "#fda4af", // rose-300
  goal: "#334155", // slate-700
  playerCrease: "#bfdbfe", // blue-200
  cpuCrease: "#fecdd3", // rose-200
  puck: "#1e293b", // slate-800
  puckRim: "#475569", // slate-600
  player: "#2563eb", // blue-600
  playerLight: "#60a5fa", // blue-400
  cpu: "#e11d48", // rose-600
  cpuLight: "#fb7185", // rose-400
  spark: "#fbbf24", // amber-400
  popup: "#fbbf24",
};
