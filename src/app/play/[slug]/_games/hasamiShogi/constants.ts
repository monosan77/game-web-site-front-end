// はさみ将棋の調整できる値

// 盤の大きさ
export const SIZE = 9;
// 先にこれだけ取ったほうが勝ち
export const WIN_CAPTURES = 5;
// 合わせてこの手数で決まらなければ、取った枚数で決める
export const MOVE_LIMIT = 100;
// 点: レベル（STAGE_MULT_MAX まで）×（WIN_POINTS ＋ 早く勝つボーナス ＋ 残った駒 × PIECE_POINTS）
export const WIN_POINTS = 1000;
// 早く勝つボーナス: (FAST_MOVES − 自分の手数) × FAST_POINTS（0 より下にはしない）
export const FAST_MOVES = 40;
export const FAST_POINTS = 30;
export const PIECE_POINTS = 100;
export const STAGE_MULT_MAX = 10;
// コンピューターが指すまでの最低の間（ms。考えるのが速すぎても、少し待ってから指す）
export const CPU_MIN_THINK_MS = 550;
// 取った駒を見せてから次へ（ms）
export const CAPTURE_SHOW_MS = 420;
// 勝ち・負けを見せる時間（ms）
export const RESULT_SHOW_MS = 1800;

// レベルごとのコンピューターの強さ（この先のレベルは最後のものを使う）
// depth: 何手先まで読むか / blunder: でたらめに指す割合 / noise: 評価のゆらぎ（大きいほど甘い手を指す）
export const LEVELS: { depth: number; blunder: number; noise: number }[] = [
  { depth: 1, blunder: 0.55, noise: 0 },
  { depth: 1, blunder: 0.2, noise: 0 },
  { depth: 2, blunder: 0.1, noise: 40 },
  { depth: 2, blunder: 0, noise: 15 },
  { depth: 3, blunder: 0, noise: 15 },
  { depth: 3, blunder: 0, noise: 0 },
];
