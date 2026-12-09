// 盤の大きさ（線の数。13×13 の交点に石を置く）
export const SIZE = 13;
// 何個並べたら勝ちか（それ以上並んでも勝ち）
export const WIN_LENGTH = 5;

// 得点: 勝ったとき「この値 × 何戦目か」の勝ち点
export const WIN_POINTS_PER_MATCH = 1000;
// 得点: 早く勝ったボーナス。(BONUS_MOVES − 自分の手数) × BONUS_POINTS（0 点より下にはしない）
export const BONUS_MOVES = 50;
export const BONUS_POINTS = 50;

// CPU が打つまでの「考えている」時間（ms）。この範囲からランダムに決める（計算にかかった時間を含む）
export const CPU_THINK_MIN_MS = 450;
export const CPU_THINK_MAX_MS = 850;

// 対戦が終わってから、勝ち負けの表示を出すまで（ms。並んだ5つが光るのを見せる）
export const MATCH_END_DELAY_MS = 900;
// 負けてから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 2000;
