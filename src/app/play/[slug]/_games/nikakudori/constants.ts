// 二角取りの調整用の値

// 盤面の大きさ（PC・横長の画面での向き）。縦長の画面では行と列を入れかえて表示する。ROWS × COLS は偶数にする
export const ROWS = 10;
export const COLS = 18;
// 絵柄の種類の数。ペア（ROWS × COLS / 2 組）を種類に順に割りふる。10 × 18 で 45 種類なら、どの絵柄も4枚ずつ
// tiles.ts の TILE_KINDS の数以下にする
export const KIND_COUNT = 45;

// 点数 = BASE_SCORE − （クリアタイムの秒 ＋ ミス・ヒント・シャッフルの足し分）× POINTS_PER_SECOND。クリアすれば最低 MIN_CLEAR_SCORE
export const BASE_SCORE = 100000;
export const POINTS_PER_SECOND = 50;
export const MIN_CLEAR_SCORE = 1000;
// ミス（違う絵柄・つながらない2枚を選んだ）1回で足す秒数
export const MISTAKE_PENALTY_SECONDS = 10;
// ヒント1回で足す秒数
export const HINT_PENALTY_SECONDS = 30;
// 手詰まりで自動シャッフルしたときに足す秒数
export const SHUFFLE_PENALTY_SECONDS = 10;

// 牌の縦の長さ（横 = 1）。画面の高さが足りないときは、MIN_TILE_ASPECT まで縦を縮める
export const TILE_ASPECT = 1.2;
export const MIN_TILE_ASPECT = 0.95;
// 盤面の外側（線だけが通る1周）の幅。牌の幅に対する割合
export const RING_RATIO = 0.45;

// つないだ線を見せる時間
export const MATCH_LINE_MS = 380;
// 「シャッフルしました」などの案内を出す時間
export const NOTICE_MS = 1800;
// クリアしてから結果を出すまで
export const CLEAR_DELAY_MS = 1800;
