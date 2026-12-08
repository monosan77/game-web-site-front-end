// 道路わたりの調整できる値。座標はマス単位（列 0〜COLS-1、段は前へ進むほど大きい）。描画は 1マス CELL px

export const COLS = 9;
// 画面に見える段数
export const VIEW_ROWS = 12;
export const CELL = 40;
export const FIELD_WIDTH = COLS * CELL;
export const FIELD_HEIGHT = VIEW_ROWS * CELL;

// 車・丸太が画面の外を回ってくる長さ（マス）。画面の左右の外に2マスずつ
export const LOOP = COLS + 4;

// 1歩跳ねるのにかかる時間（秒）。跳ねている間に押した方向は、2つまで覚えておいて続けて動く
export const HOP_TIME = 0.12;
export const MAX_QUEUED = 2;

// キャラを画面の下から何段目に保つか（これより上に進むと画面が流れる）
export const PLAYER_SCREEN_ROW = 3;
// 画面がキャラに追いつく速さ（大きいほどすぐ追いつく）
export const CAMERA_FOLLOW = 8;
// 追い立て: 動き始めてから画面が自動で進む速さ（段/秒）。進んだ距離で最初から最後まで上げる
export const PUSH_SPEED_START = 0.3;
export const PUSH_SPEED_MAX = 0.6;
export const PUSH_SPEED_RAMP_ROWS = 400;
// 画面の下の端からこれだけはみ出したら、置いていかれたとして終わり（段）
export const LEFT_BEHIND_MARGIN = 0.6;

// 当たり判定: キャラの左右の幅の半分（マス）。車・電車の当たりは少し小さく、丸太は少し甘くする
export const PLAYER_HALF_WIDTH = 0.3;
export const LOG_GRACE = 0.15;
// 丸太ごと画面の外に流されたら終わり（キャラの中心が、端からこれだけ外へ出たら）
export const SWEPT_MARGIN = 0.4;

// 電車: 長さ（マス）・速さ（マス/秒）・来る前に警告ランプを点ける時間（秒）
export const TRAIN_LENGTH = 14;
export const TRAIN_SPEED = 24;
export const TRAIN_WARNING = 1.5;

// 点数: いちばん遠くまで進んだ段数ごと・コイン1枚
export const ROW_POINTS = 10;
export const COIN_POINTS = 50;

// 序盤の固定コースの段数（course.ts）。そのあとはランダム
export const FIXED_ROWS = 50;
// ランダムな区間の難しさが最大になるまでの段数
export const DIFFICULTY_RAMP_ROWS = 300;

// ロジックを進める時間の幅（秒）。端末の速さで動きが変わらないよう、決まった幅で進める
export const STEP = 1 / 120;

// 終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 1300;

export const COLORS = {
  grass: "#86efac",
  grassDark: "#6ee7a0",
  tree: "#15803d",
  treeLight: "#22c55e",
  trunk: "#92400e",
  road: "#64748b",
  roadDark: "#5b6779",
  roadLine: "rgba(255, 255, 255, 0.55)",
  river: "#60a5fa",
  riverDark: "#3b82f6",
  wave: "rgba(255, 255, 255, 0.35)",
  log: "#a16207",
  logLight: "#ca8a04",
  logEnd: "#78350f",
  rail: "#a8a29e",
  railTie: "#78716c",
  railSteel: "#e7e5e4",
  train: "#dc2626",
  trainWindow: "#fef3c7",
  lamp: "#ef4444",
  lampOff: "#7f1d1d",
  coin: "#facc15",
  coinEdge: "#ca8a04",
  // キャラ（リス）
  fur: "#c2763a",
  furLight: "#f5d0a9",
  furDark: "#8a4b1d",
  eye: "#1f2937",
  shadow: "rgba(15, 23, 42, 0.2)",
  text: "#ffffff",
  textShadow: "rgba(15, 23, 42, 0.7)",
};

// 車の色（台ごとに順に使う）
export const CAR_COLORS = ["#f97316", "#a855f7", "#0ea5e9", "#facc15", "#ec4899", "#14b8a6"];
