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

// Canvas の配色（Tailwind の色に合わせる）
export const COLORS = {
  cellLight: "#f1f5f9", // slate-100
  cellDark: "#e8edf3",
  obstacle: "#475569", // slate-600
  obstacleTop: "#64748b", // slate-500
  obstacleWarning: "#f97316", // orange-500（出現の予告）
  obstacleWaiting: "rgba(71, 85, 105, 0.35)", // 設置待ち（体がどくのを待っている）
  snake: "#10b981", // emerald-500
  snakeHead: "#059669", // emerald-600
  snakeOver: "#94a3b8", // slate-400
  eyeWhite: "#ffffff",
  eyePupil: "#0f172a", // slate-900
  apple: "#ef4444", // red-500
  appleShade: "#dc2626", // red-600
  appleHighlight: "rgba(255, 255, 255, 0.55)",
  appleGlow: "rgba(239, 68, 68, 0.45)",
  appleStem: "#78350f", // amber-900
  appleLeaf: "#22c55e", // green-500
};
