// 色水わけの調整用の値。長さは画面の幅を 300 とした単位、時間は秒

// 画面の大きさ（縦長 3:4）
export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 400;

// 1本のビンに入る層の数
export const CAPACITY = 4;
// 色の数: 1ステージ目 → 1ステージごとに +1 → 最大
export const START_COLORS = 3;
export const MAX_COLORS = 9;
// 空のビンの数
export const EMPTY_BOTTLES = 2;

// 残り時間: はじめ。ステージを解くと「色の数 × TIME_PER_COLOR」秒ふえる
export const TIME_START = 90;
export const TIME_PER_COLOR = 5;
// 色が最大になったあと（START_COLORS から MAX_COLORS まで増えきったあと）は、1ステージごとに
// ふえる時間を TIME_DECAY 秒ずつ減らす（いつまでも続かないように）。ただし「色の数 × TIME_MIN_PER_COLOR」秒は残す
export const TIME_DECAY = 3;
export const TIME_MIN_PER_COLOR = 2;
// 残り時間がこれ以下になったら、時間の表示を赤くする
export const TIME_WARNING = 10;

// ステージの点（何ステージ目か × STAGE_POINTS）と、手数のボーナス（（めやす − 手数）× MOVE_BONUS）
export const STAGE_POINTS = 100;
export const MOVE_BONUS = 20;
// 手数のめやす = 色の数 × PAR_PER_COLOR
export const PAR_PER_COLOR = 4;

// 注ぐ動きの時間と、ステージを解いてから次のステージまでの時間（この間は時間を止める）
export const POUR_TIME = 0.42;
export const CLEAR_TIME = 1.2;
// 時間切れから結果の表示までの時間（ms）
export const GAME_OVER_DELAY_MS = 1500;

// 解けるか調べるときに、調べる盤面の数の上限（こえたら作り直す）
export const SOLVER_LIMIT = 60000;
