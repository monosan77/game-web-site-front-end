// スライドパズルの調整できる値

// 選べる盤の大きさ。点 = base ＋ max(0, parSeconds − かかった秒) × TIME_POINTS ＋ max(0, parMoves − 手数) × MOVE_POINTS
// 大きい盤の点が、小さい盤の最高点を下回らないように base を決めている（3×3 は最高 2,000、4×4 は最高 6,050）
export const SIZES: { size: number; name: string; base: number; parSeconds: number; parMoves: number }[] = [
  { size: 3, name: "かんたん", base: 1000, parSeconds: 60, parMoves: 80 },
  { size: 4, name: "ふつう", base: 3000, parSeconds: 180, parMoves: 250 },
  { size: 5, name: "むずかしい", base: 7000, parSeconds: 420, parMoves: 600 },
];
export const TIME_POINTS = 10;
export const MOVE_POINTS = 5;
// 混ぜるときに、あいたマスをでたらめに動かす回数（マスの数 × これ）
export const SHUFFLE_PER_CELL = 30;
// パネルがすべる時間（ms）
export const SLIDE_MS = 110;
// そろってから結果を出すまで（ms）
export const GAME_OVER_DELAY_MS = 2600;
// 選んだ大きさを覚えておくキー
export const SIZE_STORAGE_KEY = "pikopla:slide-puzzle:size";
