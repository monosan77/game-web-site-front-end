// 色ハンマーもぐらたたきの調整用の値（時間はすべて秒）

// 穴の数（3 × 3）
export const COLS = 3;
export const HOLES = COLS * COLS;
// このミスの数でゲーム終了（逃がした・違う色で叩いた・爆弾を叩いた）
export const MISS_LIMIT = 3;

// 1匹の点。コンボ5ごとに倍率が 0.5 上がる（最大 ×3）
export const HIT_POINTS = 100;
export const COMBO_STEP = 5;
export const COMBO_RATE_STEP = 0.5;
export const MAX_COMBO_RATE = 3;
// 前に叩いたもぐらと同じ色を続けて叩いたときのボーナス（色を切りかえずに済む順で叩くと得）
export const SAME_COLOR_BONUS = 50;
// 虹もぐらの点（どの色でも叩ける。ミスを1つ取りもどす）
export const RAINBOW_POINTS = 300;

// もぐらが出ている時間: はじめ → 1秒ごとに縮む → 最短
export const LIFE_START = 1.9;
export const LIFE_SHRINK_PER_SEC = 0.012;
export const LIFE_MIN = 0.75;
// 次のもぐらが出るまでの間: はじめ → 1秒ごとに縮む → 最短
export const SPAWN_START = 1.25;
export const SPAWN_SHRINK_PER_SEC = 0.009;
export const SPAWN_MIN = 0.38;
// 同時に出ている数の上限: 1 から、この秒数ごとに1つ増える（最大 MAX_UP）
export const MORE_UP_EVERY = 15;
export const MAX_UP = 5;
// この秒数までは赤・青の2色だけ
export const TWO_COLORS_UNTIL = 12;

// 特別なもぐらが出始める時間と、出る割合
export const RAINBOW_FROM = 20;
export const RAINBOW_RATE = 0.05;
export const BOMB_FROM = 25;
export const BOMB_RATE_START = 0.08;
export const BOMB_RATE_MAX = 0.2;
export const CHAMELEON_FROM = 40;
export const CHAMELEON_RATE_START = 0.06;
export const CHAMELEON_RATE_MAX = 0.15;
// 特別なもぐらの割合が、出始めてから1秒ごとに増える量
export const SPECIAL_RATE_GROWTH = 0.002;
// カメレオンの色が変わる間隔
export const CHAMELEON_CYCLE = 0.55;

// 出てくる・引っこむ・叩かれたあとの表示の時間
export const RISE_TIME = 0.12;
export const LEAVE_TIME = 0.15;
export const HIT_SHOW_TIME = 0.35;
export const ANGRY_SHOW_TIME = 0.5;

// 最後のミスから結果の表示までの時間（ms）
export const GAME_OVER_DELAY_MS = 1200;
