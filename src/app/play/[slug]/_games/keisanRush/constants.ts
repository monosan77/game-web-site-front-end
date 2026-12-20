// 計算ラッシュの調整できる値

// 制限時間（秒）
export const TIME_LIMIT = 60;
// 何問正解するとレベルが上がるか
export const LEVEL_UP_EVERY = 5;
// レベルの上限（問題の種類は 7 でそろい、そこから先は点だけが上がる）。スコアの上限を決めるためにも止める
export const LEVEL_MAX = 10;
// 1問の点（レベル × これ）
export const POINTS_PER_LEVEL = 10;
// 連続正解の倍率（1問ごとに +STEP、MAX まで）。まちがえると 1 に戻る
export const COMBO_STEP = 0.1;
export const COMBO_MAX = 3;
// まちがえたとき、正しい答えを見せる時間（ms。この間は入力できない）
export const WRONG_PAUSE_MS = 700;
// 正解したあと、次の問題を出すまで（ms）
export const NEXT_DELAY_MS = 120;
// 始まる前のカウント（秒）
export const COUNTDOWN = 3;
// 残りこの秒数から、1秒ごとに音で知らせる
export const HURRY_SECONDS = 5;
export const GAME_OVER_DELAY_MS = 2500;
