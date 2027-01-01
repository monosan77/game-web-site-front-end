// 盤のマスの数（縦長の画面のときの向き。横長の画面では縦と横を入れかえて描く）
export const COLS = 9;
export const ROWS = 11;

// 計算を進める1回の時間（秒）。画面の速さや倍速で結果が変わらないよう、いつも同じ幅で進める
export const STEP = 1 / 60;

// 次の波が自動で来るまでの時間（秒）。前の波の敵が出そろってから数える
export const WAVE_INTERVAL = 22;
// 敵が1体もいなくなったら、残りをここまで縮める（秒）
export const WAVE_INTERVAL_CLEARED = 6;
// 早く呼んだときにもらえる資材（残り1秒あたり）
export const EARLY_GOLD_PER_SECOND = 1.2;

// 波が始まるたびにもらえる資材（はじめの波は0）。後の波ほど増える
export const WAVE_GOLD = { base: 20, step: 6 } as const;

// 売ったときに戻る資材の割合
export const SELL_RATE = 0.7;

// ★の条件。失った耐久がこの数以下なら3つ・2つ（それより多くても、守りきれば1つ）
export const STAR_LOSS = [2, 9] as const;

export const DIFFICULTIES = [
  { key: "normal", label: "ふつう", hp: 1, speed: 1, lives: 20 },
  { key: "hard", label: "むずかしい", hp: 1.2, speed: 1.05, lives: 20 },
  { key: "master", label: "達人", hp: 1.38, speed: 1.08, lives: 15 },
] as const;
export type DifficultyKey = (typeof DIFFICULTIES)[number]["key"];

export const SPEEDS = [1, 2, 3] as const;

// 結果の★が1つずつ出るまでの時間と間隔（秒）。音と絵をそろえる
export const STAR_DELAY = 1.3;
export const STAR_STEP = 0.32;
