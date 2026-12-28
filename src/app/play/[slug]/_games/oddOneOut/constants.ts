// なかまはずれ探しの調整できる値

// 制限時間（秒）
export const TIME_LIMIT = 60;
// 何問見つけるとレベルが上がるか
export const LEVEL_UP_EVERY = 3;
// レベルの上限。スコアの上限を決めるためにも止める
export const LEVEL_MAX = 10;
// 1問の点（レベル × これ）
export const POINTS_PER_LEVEL = 100;
// まちがえたときに減る時間（秒）。でたらめに押し続けても得をしないようにする
export const MISS_PENALTY_SECONDS = 3;
// 見つけられないまま、この秒数がたつと、答えのマスがゆれて教える
export const HINT_SECONDS = 8;
// 見つけたあと、次の問題を出すまで（ms）
export const NEXT_DELAY_MS = 250;
// 始まる前のカウント（秒）
export const COUNTDOWN = 3;
// 残りこの秒数から、1秒ごとに音で知らせる
export const HURRY_SECONDS = 5;
export const GAME_OVER_DELAY_MS = 2500;

// レベルごとの、1辺のマス数と、違いの細かさ（1: すぐ分かる 〜 3: よく見ないと分からない）の出やすさ
export type LevelInfo = { size: number; tiers: (1 | 2 | 3)[] };
export const LEVELS: LevelInfo[] = [
  { size: 3, tiers: [1] },
  { size: 4, tiers: [1, 2] },
  { size: 4, tiers: [2] },
  { size: 5, tiers: [1, 2] },
  { size: 5, tiers: [2] },
  { size: 5, tiers: [2, 3] },
  { size: 6, tiers: [2] },
  { size: 6, tiers: [2, 3] },
  { size: 7, tiers: [2, 3] },
  { size: 7, tiers: [3] },
];

// 色の問題の、明るさの差（oklch の L）。色の見え方に左右されにくいよう、色あいではなく明るさを変える
export const COLOR_STEPS = { 1: 0.16, 2: 0.09, 3: 0.055 };
export const COLOR_LIGHTNESS = 0.66;
export const COLOR_HUES = [25, 60, 140, 200, 255, 300, 350];
