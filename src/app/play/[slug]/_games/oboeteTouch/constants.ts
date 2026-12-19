// おぼえてタッチの調整できる値

// ミスできる回数（これだけミスすると終わり）
export const LIVES = 3;
// 1面目に光るマスの数（面ごとに 1 つずつ増える）
export const FIRST_LIT = 3;
// 光るマスの上限（6×6 の半分）。ここから先は同じ数が続く
export const LIT_MAX = 18;
// 光るマスの数ごとのマス目の大きさ（数がこれ以下なら、この大きさ）
export const GRID_STEPS: { maxLit: number; size: number }[] = [
  { maxLit: 4, size: 3 },
  { maxLit: 7, size: 4 },
  { maxLit: 11, size: 5 },
  { maxLit: LIT_MAX, size: 6 },
];
// 光らせる前の「おぼえて」の間（ms）
export const READY_MS = 700;
// 光らせておく時間（ms）= BASE + 光るマス1つあたり × 数
export const SHOW_BASE_MS = 800;
export const SHOW_PER_CELL_MS = 150;
// クリアしてから次の面まで（ms）
export const CLEAR_DELAY_MS = 900;
// ミスしてから答えを見せてやり直すまで（ms）
export const MISS_DELAY_MS = 1500;
// 1面の点 = 光るマスの数 × 光るマスの数 × これ
export const POINTS_PER_CELL2 = 10;
export const GAME_OVER_DELAY_MS = 2000;
