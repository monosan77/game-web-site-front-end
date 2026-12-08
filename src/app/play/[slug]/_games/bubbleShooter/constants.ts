// バブルシューターの調整できる値。座標は論理座標（横 FIELD_WIDTH × 縦 FIELD_HEIGHT、y は下向き）

// 玉の半径。1段に COLS 個（奇数の段は半個ずらして COLS - 1 個）並ぶ。盤面の幅（320）を COLS 個で割り切る大きさにする
export const RADIUS = 40 / 3;
export const COLS = 12;
// 段の間隔（六角形に詰めたときの高さ）
export const ROW_HEIGHT = RADIUS * Math.sqrt(3);

export const FIELD_WIDTH = RADIUS * 2 * COLS;
export const FIELD_HEIGHT = 440;

// 盤面のマスの段数（天井が下がる分も含めた、玉を置ける段の上限）
export const GRID_ROWS = 18;
// 天井から数えてこの段（0 始まり）に玉がかかったら終わり。下の線はこの段の上の端に引く
export const DEAD_ROW = 14;

// 撃つ位置（発射台の中心）と、次の玉を置く位置
export const SHOOTER_X = FIELD_WIDTH / 2;
export const SHOOTER_Y = 404;
export const NEXT_X = 62;
export const NEXT_Y = 414;
// 次の玉をタップして入れ替えられる範囲（半径）
export const SWAP_HIT_RADIUS = 34;

// 撃つ向きの範囲。水平からこの角度（ラジアン）より下には向けない
export const MIN_ANGLE = (10 * Math.PI) / 180;
// 玉の速さ（px/s）
export const SHOT_SPEED = 1100;
// 当たりの判定に使う距離。玉の直径より少し小さくし、すき間を通り抜けやすくする
export const HIT_DISTANCE = RADIUS * 2 - 4;
// ロジックを進める時間の幅（秒）。1回に動く距離が玉の半径より十分小さくなるようにする
export const STEP = 1 / 240;

// ガイド線で見せる、壁での跳ね返りの回数
export const GUIDE_BOUNCES = 1;

// 消えるのに必要な、同じ色のつながりの数
export const MATCH_COUNT = 3;
// 消せない玉をこの回数撃つと、天井が1段下がる（用意した面。エンドレスは stages.ts で決める）
export const MISS_LIMIT = 5;

// 点数: 消した玉1個ごと、落とした玉（落とした数 n のとき n × n × これ）
export const POP_POINTS = 10;
export const DROP_POINTS = 20;
// クリアのボーナス: 最大から、撃った回数 × PER_SHOT を引く（下限あり）
export const CLEAR_BONUS_MAX = 3000;
export const CLEAR_BONUS_PER_SHOT = 40;
export const CLEAR_BONUS_MIN = 500;

// クリアしてから次の面が始まるまで（秒）
export const CLEAR_WAIT = 1.6;
// 面の始めに「STAGE N」を出す時間（秒）
export const BANNER_TIME = 1.4;

// キーボードで向きを変える速さ（ラジアン/秒）
export const KEY_TURN_SPEED = 1.6;

// 終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 1400;

// 玉の色（塗り・ふち・模様の色）。模様は色の見分けがつきにくい人のため、色ごとに形を変える（draw.ts）
export const BUBBLE_COLORS: { fill: string; edge: string; mark: string; name: string }[] = [
  { fill: "#f87171", edge: "#dc2626", mark: "#fee2e2", name: "赤" },
  { fill: "#facc15", edge: "#ca8a04", mark: "#fef9c3", name: "黄" },
  { fill: "#4ade80", edge: "#16a34a", mark: "#dcfce7", name: "緑" },
  { fill: "#60a5fa", edge: "#2563eb", mark: "#dbeafe", name: "青" },
  { fill: "#c084fc", edge: "#9333ea", mark: "#f3e8ff", name: "紫" },
  { fill: "#fb923c", edge: "#ea580c", mark: "#ffedd5", name: "橙" },
];

export const FIELD_COLORS = {
  background: "#eef2ff",
  ceiling: "#6366f1",
  ceilingEdge: "#4338ca",
  wall: "#c7d2fe",
  deadLine: "#f87171",
  deadLineWarning: "#dc2626",
  guide: "rgba(55, 48, 163, 0.45)",
  bottom: "#e0e7ff",
  text: "#3730a3",
  textSub: "rgba(55, 48, 163, 0.6)",
  missDot: "#6366f1",
  missDotUsed: "rgba(99, 102, 241, 0.2)",
  banner: "rgba(30, 27, 75, 0.75)",
};
