// 盤面の大きさ（8×8）
export const SIZE = 8;

// 得点: 勝ったとき「この値 × 何戦目か」の勝ち点
export const WIN_POINTS_PER_MATCH = 1000;
// 得点: 勝ったとき、石の差1つごとの点
export const DIFF_POINTS = 100;

// CPU が打つまでの「考えている」時間（ms）。この範囲からランダムに決める（計算にかかった時間を含む）
export const CPU_THINK_MIN_MS = 400;
export const CPU_THINK_MAX_MS = 800;
// こちらがパスしたあとは、パスの表示を読めるよう CPU が打つまで少し長く待つ（ms）
export const CPU_AFTER_PASS_EXTRA_MS = 600;

// 「パス」の表示を出しておく時間（ms）
export const PASS_NOTICE_MS = 1400;
// 対戦が終わってから、勝ち負けの表示を出すまで（ms。最後の石が返るのを見せる）
export const MATCH_END_DELAY_MS = 700;
// 負けてから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1800;

// 石が返る動きで、置いた石から1マス離れるごとの遅れ（ms。動きの長さは globals.css の stone-flip）
export const FLIP_STAGGER_MS = 45;
