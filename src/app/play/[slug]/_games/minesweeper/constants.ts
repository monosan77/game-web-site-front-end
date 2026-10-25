// 得点: 開けたマス1つあたり
export const SCORE_PER_CELL = 10;
// 得点: ステージクリアのボーナス（この値 × ステージ番号）
export const STAGE_CLEAR_BONUS = 200;
// タイムボーナスの最大値（安全なマス1つあたり）。開始直後にクリアするとこの値 × 安全なマスの数
export const TIME_BONUS_PER_CELL = 5;
// タイムボーナスが0になるまでの時間（安全なマス1つあたりの ms）。経過時間に比例して減る
export const TIME_BONUS_MS_PER_CELL = 800;

// 勘のいらない盤面を探すときの、作り直しの上限回数（超えたら最後に作った盤面を使う）
export const GENERATE_MAX_ATTEMPTS = 3000;

// 連鎖して開くマスの演出: 1段ごとの遅れと、遅れの上限（ms）
export const REVEAL_STAGGER_MS = 22;
export const REVEAL_STAGGER_MAX_MS = 400;
// クリアしてから次のステージに進むまで（ms）
export const STAGE_CLEAR_DELAY_MS = 1600;
// 地雷を踏んでから、リザルトを出すまで（盤面の答えを見せる時間。ms）
export const GAME_OVER_DELAY_MS = 1200;

// 数字の色（1〜8）
export const NUMBER_COLORS = [
  "",
  "text-blue-600",
  "text-emerald-600",
  "text-rose-600",
  "text-indigo-700",
  "text-amber-700",
  "text-teal-600",
  "text-slate-800",
  "text-slate-500",
];
