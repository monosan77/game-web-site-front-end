// まるっとマージの調整できる値。座標は論理座標（横 FIELD_WIDTH × 縦 FIELD_HEIGHT、y は下向き）

export const FIELD_WIDTH = 350;
export const FIELD_HEIGHT = 450;

// 段階ごとの半径（1段階目がいちばん小さい。11段階）
export const RADII = [12, 16, 21, 27, 33, 40, 48, 57, 67, 78, 90];
export const MAX_LEVEL = RADII.length;
// 落とせるのは、小さいほうからこの段階まで
export const DROP_LEVELS = 5;

// 持っている玉を出す高さ（玉の中心）と、はみ出しの線
export const HOLD_Y = 46;
export const LINE_Y = 96;

// 落としてから次を落とせるまで（秒）
export const DROP_COOLDOWN = 0.5;
// 線より上に出ていても数えない、生まれてからの時間（秒）。落としたばかり・合体したばかりの玉
export const OVER_GRACE = 1.2;
// 線より上に続けてはみ出したら終わりになる時間（秒）
export const OVER_LIMIT = 2;

// 物理演算
export const GRAVITY = 1500;
export const RESTITUTION = 0.12;
export const FRICTION = 0.25;
export const ITERATIONS = 10;
// 合体した玉に与える、上向きの小さな跳ね（px/s）
export const MERGE_POP = 120;

// いちばん大きい玉どうしで消したときのボーナス
export const VANISH_BONUS = 100;

// キーボードで動かす速さ（px/s）
export const KEY_SPEED = 320;

// 終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 1400;

// 段階ごとの色（塗り・ふち）
export const COLORS: { fill: string; edge: string }[] = [
  { fill: "#fbcfe8", edge: "#ec4899" },
  { fill: "#fecaca", edge: "#ef4444" },
  { fill: "#fed7aa", edge: "#f97316" },
  { fill: "#fef08a", edge: "#eab308" },
  { fill: "#d9f99d", edge: "#65a30d" },
  { fill: "#bbf7d0", edge: "#16a34a" },
  { fill: "#99f6e4", edge: "#0d9488" },
  { fill: "#bae6fd", edge: "#0284c7" },
  { fill: "#c7d2fe", edge: "#4f46e5" },
  { fill: "#ddd6fe", edge: "#7c3aed" },
  { fill: "#fde68a", edge: "#d97706" },
];

export const BOX_COLORS = {
  background: "#fff7ed",
  top: "#ffedd5",
  wall: "#fdba74",
  line: "#fb923c",
  lineWarning: "#ef4444",
  guide: "rgba(124, 45, 18, 0.18)",
  face: "#3f2a1d",
  cheek: "rgba(244, 114, 182, 0.45)",
};
