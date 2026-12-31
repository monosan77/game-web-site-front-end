// 盤のマスの数（縦長の画面のときの向き。横長の画面では縦と横を入れかえて描く）
export const COLS = 9;
export const ROWS = 11;

// 計算を進める1回の時間（秒）。画面の速さや倍速で結果が変わらないよう、いつも同じ幅で進める
export const STEP = 1 / 60;

// 次の波が自動で来るまでの時間（秒）。前の波の敵が出そろってから数える
export const WAVE_INTERVAL = 22;
// 敵が1体もいなくなったら、残りをここまで縮める（秒）
export const WAVE_INTERVAL_CLEARED = 6;
// 早く呼んだときにもらえるお金（残り1秒あたり）
export const EARLY_GOLD_PER_SECOND = 1.2;

// 波が始まるたびにもらえるお金（はじめの波は0）。後の波ほど増える
export const WAVE_GOLD = { base: 20, step: 6 } as const;

// 売ったときに戻るお金の割合
export const SELL_RATE = 0.7;

// ★の条件。失ったライフがこの数以下なら3つ・2つ（それより多くても、守りきれば1つ）
export const STAR_LOSS = [2, 9] as const;

export const DIFFICULTIES = [
  { key: "normal", label: "ふつう", hp: 1, speed: 1, lives: 20 },
  { key: "hard", label: "むずかしい", hp: 1.2, speed: 1.05, lives: 20 },
  { key: "master", label: "達人", hp: 1.38, speed: 1.08, lives: 15 },
] as const;
export type DifficultyKey = (typeof DIFFICULTIES)[number]["key"];

export const SPEEDS = [1, 2, 3] as const;
