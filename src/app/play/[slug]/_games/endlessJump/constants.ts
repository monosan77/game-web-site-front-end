// 1マスの大きさ（論理座標の px）。1マス = 1m として距離を数える
export const TILE = 40;
// 画面（論理座標）。横 15 マス × 縦 10 マス
export const FIELD_WIDTH = 600;
export const FIELD_HEIGHT = 400;
// キャラを置く画面上の横位置
export const PLAYER_SCREEN_X = 150;
// キャラの当たり判定の大きさ（正方形）
export const PLAYER_SIZE = 28;

// 走る速さ（px/秒）。距離に応じて BASE から MAX まで上がる
export const BASE_SPEED = 300;
export const MAX_SPEED = 540;
// 最高速になる距離（m）
export const SPEED_UP_DISTANCE = 2000;

// 重力と、ジャンプの初速（px/秒）。初速 730 で、押し続けると約 2.8 マスの高さまで跳ぶ
export const GRAVITY = 2400;
export const JUMP_VELOCITY = 730;
export const DOUBLE_JUMP_VELOCITY = 600;
// 上昇中にボタンを離したときに残す速さの割合（小さいほど、短く押したときに低くなる）
export const JUMP_CUT = 0.45;
export const MAX_FALL_SPEED = 1200;
// 足場から落ちた直後でもジャンプできる時間と、着地の直前に押したジャンプを覚えておく時間（秒）
export const COYOTE_TIME = 0.08;
export const JUMP_BUFFER = 0.12;

// 鳥の飛ぶ速さ（キャラの走る速さに対する割合）。キャラが速くなると鳥も速くなり、区間に描いた位置でちょうどすれ違う
export const BIRD_SPEED_RATIO = 0.6;
// 鳥が画面の右端からどれだけ外で飛び始めるか（px）。この間は画面の右端に「！」で予告する
export const BIRD_WARNING_DISTANCE = 200;
// 波打つ鳥の上下の幅（px）と、1往復で進む距離（px）
export const BIRD_WAVE_AMPLITUDE = 40;
export const BIRD_WAVE_LENGTH = 200;

// 得点: 1m ごとの点と、コイン1枚の点
export const SCORE_PER_METER = 10;
export const COIN_POINTS = 30;

// エリア（背景の色が変わる区切り。m）
export const AREA_LENGTH = 500;
// 空の飾り: sun（太陽）・sunset（沈む夕日）・night（月と星）・snow（降る雪）・ember（舞い上がる火の粉）
export type SkyDecoration = "sun" | "sunset" | "night" | "snow" | "ember";
export const AREAS: {
  name: string;
  skyTop: string;
  skyBottom: string;
  hill: string;
  ground: string;
  grass: string;
  decoration: SkyDecoration;
}[] = [
  {
    name: "そうげん",
    skyTop: "#7dd3fc",
    skyBottom: "#e0f2fe",
    hill: "#86efac",
    ground: "#a16207",
    grass: "#22c55e",
    decoration: "sun",
  },
  {
    name: "ゆうやけ",
    skyTop: "#fb923c",
    skyBottom: "#fde68a",
    hill: "#f59e0b",
    ground: "#78350f",
    grass: "#ea580c",
    decoration: "sunset",
  },
  {
    name: "よぞら",
    skyTop: "#1e1b4b",
    skyBottom: "#4338ca",
    hill: "#312e81",
    ground: "#334155",
    grass: "#818cf8",
    decoration: "night",
  },
  {
    name: "ゆきやま",
    skyTop: "#93c5fd",
    skyBottom: "#f8fafc",
    hill: "#e2e8f0",
    ground: "#64748b",
    grass: "#f8fafc",
    decoration: "snow",
  },
  {
    name: "かざん",
    skyTop: "#7f1d1d",
    skyBottom: "#f97316",
    hill: "#450a0a",
    ground: "#292524",
    grass: "#ef4444",
    decoration: "ember",
  },
];

// 演出: 空中で残すキャラの残像の数と間隔（秒）。この速さ（px/秒）を超えると、画面に風の線を流す
export const TRAIL_COUNT = 5;
export const TRAIL_INTERVAL = 0.03;
export const SPEED_LINE_FROM = 380;

// ミスしてから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 700;

// タブ復帰時などにフレーム間隔が空いても、まとめて進みすぎないようにする上限（秒）
export const MAX_FRAME_DELTA = 0.05;

// 配色（Tailwind の色に合わせる）
export const COLORS = {
  player: "#2563eb", // blue-600（サイトのメインの色）
  playerDark: "#1d4ed8", // blue-700
  eye: "#ffffff",
  pupil: "#0f172a", // slate-900
  spike: "#94a3b8", // slate-400
  spikeDark: "#475569", // slate-600
  platform: "#f8fafc", // slate-50
  platformEdge: "#cbd5e1", // slate-300
  coin: "#facc15", // yellow-400
  coinEdge: "#ca8a04", // yellow-600
  bird: "#f43f5e", // rose-500
  birdWave: "#a855f7", // purple-500
  birdWing: "#ffffff",
  beak: "#f59e0b", // amber-500
  warning: "#ef4444", // red-500
  dust: "rgba(255, 255, 255, 0.8)",
  popup: "#ffffff",
  popupStroke: "rgba(15, 23, 42, 0.6)",
};
