// 10をつくるの調整用の値

// 盤面の大きさ（縦長の画面での向き）。横長の画面では行と列を入れかえて表示する
export const ROWS = 17;
export const COLS = 10;
// 囲んだ数字の合計がこの数なら消える
export const TARGET = 10;

// 制限時間（秒）
export const TIME_LIMIT = 120;
// 残りがこの秒数になったら、時間を赤くして毎秒音を鳴らす
export const WARNING_SECONDS = 10;

// 消した数字1個の点
export const POINTS_PER_CELL = 10;
// 全部消したとき、残り時間1秒あたりに足す点
export const TIME_BONUS_PER_SECOND = 10;

// 終わってから結果を出すまで
export const END_DELAY_MS = 1800;
// 消えていく数字を見せる時間
export const VANISH_MS = 320;
// 10 にならなかった囲みを揺らして見せる時間
export const MISS_MS = 420;

// 数字ごとの色（1〜9）
export const NUMBER_COLORS = [
  "",
  "bg-rose-400",
  "bg-orange-400",
  "bg-amber-400",
  "bg-lime-500",
  "bg-emerald-500",
  "bg-cyan-500",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-fuchsia-500",
];
