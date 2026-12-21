// ことばさがしの調整できる値

// 始めの持ち時間（秒）
export const START_TIME = 90;
// 言葉を1つ見つけたら増える時間（秒）
export const WORD_TIME = 5;
// 面をクリアしたら増える時間（秒）
export const CLEAR_TIME = 15;
// 持ち時間の上限（秒）
export const TIME_MAX = 120;
// 残りこの秒数から、1秒ごとに音で知らせる
export const HURRY_SECONDS = 5;
// 1文字の点（文字数 × これ × 面の番号）
export const POINTS_PER_LETTER = 10;
// クリアの点（これ × 面の番号）
export const CLEAR_POINTS = 100;
// 点に掛ける面の番号の上限（これより先の面も、この番号で数える）
export const STAGE_MULT_MAX = 10;
// クリアしてから次の面まで（ms。この間は時間が減らない）
export const NEXT_STAGE_MS = 1400;
export const GAME_OVER_DELAY_MS = 2000;

// 言葉の向き（行・列の増え方）
export type Direction = readonly [number, number];
const RIGHT: Direction = [0, 1];
const DOWN: Direction = [1, 0];
const DOWN_RIGHT: Direction = [1, 1];
const UP_RIGHT: Direction = [-1, 1];
const LEFT: Direction = [0, -1];
const UP: Direction = [-1, 0];
const UP_LEFT: Direction = [-1, -1];
const DOWN_LEFT: Direction = [1, -1];

// 面ごとの形（この面以降はいちばん最後の形）
export const STAGES: { size: number; words: number; directions: Direction[] }[] = [
  { size: 6, words: 5, directions: [RIGHT, DOWN] },
  { size: 6, words: 6, directions: [RIGHT, DOWN] },
  { size: 7, words: 6, directions: [RIGHT, DOWN, DOWN_RIGHT] },
  { size: 7, words: 7, directions: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT] },
  { size: 8, words: 7, directions: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT, LEFT, UP] },
  { size: 8, words: 8, directions: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT, LEFT, UP, UP_LEFT, DOWN_LEFT] },
];
