import type { Difficulty } from "@/app/play/[slug]/_games/snake/logic";

// 先行入力として受け付ける方向転換の数（素早い U ターンなどを取りこぼさないため）
export const MAX_QUEUED_DIRECTIONS = 2;

// タブ復帰時などにフレーム間隔が空いても、まとめて何マスも進まないようにする上限（ms）
export const MAX_FRAME_DELTA = 100;

export const DIFFICULTIES: { value: Difficulty; label: string; description: string }[] = [
  { value: "easy", label: "かんたん", description: "ゆっくり始まる" },
  { value: "normal", label: "ふつう", description: "ほどよい速さで始まる" },
  { value: "hard", label: "むずかしい", description: "最初から速い。そのぶん1個の点数が高い" },
];

export const DEFAULT_DIFFICULTY: Difficulty = "normal";

// 最後に選んだ難易度をこのブラウザに覚えておく
export const DIFFICULTY_STORAGE_KEY = "playhub:snake:difficulty";

// エサを食べたときの演出
export const BURST_DURATION = 520; // 火花が散る時間（ms）
export const BURST_SPARKS = 12; // 1回に散る火花の数
export const POPUP_DURATION = 750; // 「+点数」が浮かんで消える時間（ms）
export const BUMP_DURATION = 180; // 盤面が弾む時間（ms）
export const BUMP_SCALE = 0.012; // 盤面が弾む大きさ（盤面に対する割合）

// ぶつかったときの衝撃の輪が広がる時間（ms）
export const CRASH_DURATION = 650;

// Canvas の配色（Tailwind の色に合わせる）
export const COLORS = {
  cellLight: "#13233b",
  cellDark: "#0f1d33",
  vignette: "rgba(2, 6, 23, 0.55)", // 盤面の四隅を暗くする
  obstacle: "#334155", // slate-700
  obstacleTop: "#64748b", // slate-500
  obstacleEdge: "rgba(255, 255, 255, 0.22)",
  obstacleWarning: "#fb923c", // orange-400（出現の予告）
  obstacleWaiting: "rgba(148, 163, 184, 0.25)", // 設置待ち（体がどくのを待っている）
  snakeOutline: "#065f46", // emerald-800
  snake: "#10b981", // emerald-500
  snakeGlow: "rgba(52, 211, 153, 0.45)",
  snakeHighlight: "rgba(255, 255, 255, 0.28)",
  snakeScale: "rgba(6, 95, 70, 0.45)",
  snakeHeadLight: "#6ee7b7", // emerald-300
  snakeHead: "#059669", // emerald-600
  snakeOver: "#64748b", // slate-500
  snakeOverOutline: "#334155", // slate-700
  tongue: "#f43f5e", // rose-500
  eyeWhite: "#ffffff",
  eyePupil: "#0f172a", // slate-900
  apple: "#ef4444", // red-500
  appleShade: "#b91c1c", // red-700
  appleHighlight: "rgba(255, 255, 255, 0.6)",
  appleGlow: "rgba(248, 113, 113, 0.7)",
  appleShadow: "rgba(0, 0, 0, 0.35)",
  appleStem: "#78350f", // amber-900
  appleLeaf: "#22c55e", // green-500
  sparks: ["#fbbf24", "#f87171", "#fde68a", "#34d399"],
  popup: "#fde68a", // amber-200
  popupStroke: "rgba(120, 53, 15, 0.9)",
  crash: "#f87171", // red-400
};
