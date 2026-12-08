// ピンボールの調整できる値。座標は論理座標（横 FIELD_WIDTH × 縦 FIELD_HEIGHT、y は下向き）

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;

// 1回に進める時間（秒）。速い玉が壁や板をすり抜けないよう細かくする
export const STEP = 1 / 480;

export const BALL_RADIUS = 7;
// 台の傾きの分の重力（px/s²）
export const GRAVITY = 1100;
// 玉の速さの上限（px/s）。1回に動く距離が玉の半径より十分小さくなるようにする
export const MAX_SPEED = 1900;
// 壁の跳ね返り
export const WALL_RESTITUTION = 0.45;

// フリッパー
export const FLIPPER_LENGTH = 46;
// 根元と先の太さの半分
export const FLIPPER_THICKNESS = 5;
// 下がっているとき・上がっているときの角度（左のフリッパー。右は左右反転）。下向きが正
export const FLIPPER_REST_ANGLE = 0.52;
export const FLIPPER_UP_ANGLE = -0.45;
// 上げる速さ・下げる速さ（rad/s）
export const FLIPPER_UP_SPEED = 26;
export const FLIPPER_DOWN_SPEED = 14;
export const FLIPPER_RESTITUTION = 0.25;

// バンパー・スリングショットではじく強さ（px/s）
export const BUMPER_KICK = 620;
export const SLING_KICK = 480;
// はじいた直後、続けて点が入らない時間（秒）
export const HIT_COOLDOWN = 0.12;

// 打ち出し。押している時間（最大 PLUNGER_CHARGE_TIME 秒）で強さを決める
export const PLUNGER_CHARGE_TIME = 1;
export const PLUNGER_MIN_SPEED = 700;
export const PLUNGER_MAX_SPEED = 1700;

// 玉の数と、ボールセーブ（打ち出してからこの秒数で落ちたら1回だけ戻す）
export const BALLS = 3;
export const BALL_SAVE_SECONDS = 8;

// 点
export const BUMPER_POINTS = 100;
export const SLING_POINTS = 10;
export const TARGET_POINTS = 200;
export const ALL_TARGETS_POINTS = 1000;
export const MAX_MULTIPLIER = 5;

// 穴（キックアウトホール）。入った玉を HOLE_HOLD 秒止めてから、左下へ打ち出す。
// HOLE_LOCKS_FOR_MULTIBALL 回入れるとマルチボール。マルチボール中に入れるとジャックポット
export const HOLE_POINTS = 300;
export const HOLE_HOLD = 0.9;
export const HOLE_EJECT_SPEED = 380;
export const HOLE_LOCKS_FOR_MULTIBALL = 2;
export const JACKPOT_POINTS = 3000;

// マルチボール。玉が2つ以上ある間は点が2倍。始まったとき MULTIBALL_SAVE_SECONDS のボールセーブがつく
export const MAX_BALLS_ON_TABLE = 2;
export const MULTIBALL_SAVE_SECONDS = 6;

// スピナー（回る板）。通った玉の速さで回り始め、半回転ごとに点が入る
export const SPINNER_POINTS = 20;
// 玉の速さ（px/s）→ 回る速さ（rad/s）
export const SPINNER_KICK = 0.06;
// 回る速さの減り方（1秒あたりの割合）
export const SPINNER_DRAG = 1.6;

// アイテム。台の上に玉があるときだけ時間が進む
// 最初は ITEM_FIRST_DELAY 秒後、そのあとは ITEM_INTERVAL 秒ごとに1つ出て、ITEM_LIFE 秒で消える（最後の ITEM_BLINK 秒は点滅）
export const ITEM_FIRST_DELAY = 15;
export const ITEM_INTERVAL = 30;
export const ITEM_LIFE = 12;
export const ITEM_BLINK = 3;
// 1回で取れるアイテム（玉がすり抜ける）と、何回も当てるアイテム（玉がはね返る）の半径
export const ITEM_SENSOR_RADIUS = 9;
export const ITEM_SOLID_RADIUS = 11;
export const ITEM_RESTITUTION = 0.5;
export const ITEM_BONUS_POINTS = 2000;
export const ITEM_SAVE_SECONDS = 10;
export const ITEM_DOUBLE_SECONDS = 20;

export type ItemKind = "bonus" | "save" | "double" | "multi";
// 当てる回数と、出やすさ（重み）
export const ITEM_KINDS: Record<ItemKind, { hits: number; weight: number }> = {
  bonus: { hits: 1, weight: 40 },
  save: { hits: 1, weight: 25 },
  double: { hits: 2, weight: 22 },
  multi: { hits: 3, weight: 13 },
};

// 落ちてから次の玉を出すまで（秒）と、終わってから結果を出すまで
export const NEXT_BALL_DELAY = 1.2;
export const GAME_OVER_DELAY_MS = 1400;

export const COLORS = {
  background: "#0f172a",
  backgroundGlow: "#1e1b4b",
  wall: "#38bdf8",
  bumper: "#f472b6",
  bumperLit: "#fdf2f8",
  sling: "#4ade80",
  target: "#fb923c",
  targetDown: "rgba(251, 146, 60, 0.18)",
  lane: "rgba(250, 204, 21, 0.25)",
  laneLit: "#facc15",
  flipper: "#f8fafc",
  ball: "#e2e8f0",
  text: "#e0e7ff",
  save: "#4ade80",
  hole: "#a78bfa",
  spinner: "#22d3ee",
  items: {
    bonus: "#facc15",
    save: "#4ade80",
    double: "#f472b6",
    multi: "#38bdf8",
  } satisfies Record<ItemKind, string>,
};
