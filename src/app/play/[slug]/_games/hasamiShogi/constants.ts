// はさみ将棋の調整できる値

// 盤の大きさ
export const SIZE = 9;
// 先にこれだけ取ったほうが勝ち
export const WIN_CAPTURES = 5;
// 合わせてこの手数で決まらなければ、取った枚数で決める
export const MOVE_LIMIT = 100;
// コンピューターが指すまでの最低の間（ms。考えるのが速すぎても、少し待ってから指す）
export const CPU_MIN_THINK_MS = 550;
// 取った駒を見せてから次へ（ms）
export const CAPTURE_SHOW_MS = 420;
// 勝ち・負けを見せる時間（ms）
export const RESULT_SHOW_MS = 1800;

// 選べるレベル。勝つと points が入る（負け・引き分けは 0 点）
// depth: 何手先まで読むか / blunder: でたらめに指す割合 / noise: 評価のゆらぎ（大きいほど甘い手を指す）
export const LEVELS: { name: string; points: number; depth: number; blunder: number; noise: number }[] = [
  { name: "入門", points: 1000, depth: 1, blunder: 0.55, noise: 0 },
  { name: "初級", points: 2000, depth: 1, blunder: 0.2, noise: 0 },
  { name: "中級", points: 3000, depth: 2, blunder: 0.1, noise: 40 },
  { name: "上級", points: 4000, depth: 2, blunder: 0, noise: 15 },
  { name: "有段", points: 5000, depth: 3, blunder: 0, noise: 15 },
  { name: "名人", points: 6000, depth: 3, blunder: 0, noise: 0 },
];
// 選んだレベルを覚えておくキー
export const LEVEL_STORAGE_KEY = "pikopla:hasami-shogi:level";
