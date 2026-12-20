import type { PieceType } from "@/app/play/[slug]/_games/blockDrop/pieces";

// 得点: 1〜4ライン同時に消したときの点（× レベル）
export const LINE_POINTS = [0, 100, 300, 500, 800];
// 4ライン消しを続けたとき（間に1〜3ライン消しを挟まない）の倍率
export const BACK_TO_BACK_MULTIPLIER = 1.5;
// 連続で消したときのボーナス（この値 × 連続回数 × レベル）。2回目の連続から入る
export const COMBO_POINTS = 50;
// ソフトドロップ・ハードドロップで1段落とすごとの点
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

// この数のラインを消すごとにレベルが1つ上がる
export const LINES_PER_LEVEL = 10;
// 落下の速さがこれ以上は上がらないレベル（このレベルではほぼ一瞬で底まで落ちる）
export const MAX_GRAVITY_LEVEL = 20;
// ソフトドロップ中の1段あたりの時間（秒）
export const SOFT_DROP_INTERVAL = 0.03;

// 着地してから固定されるまでの猶予（秒）と、その間に動かして猶予を延ばせる回数
export const LOCK_DELAY = 0.5;
export const MAX_LOCK_RESETS = 15;

// 左右キー（ボタン）を押し続けたとき: 連続移動が始まるまで（秒）と、連続移動の間隔（秒）
export const AUTO_REPEAT_DELAY = 0.16;
export const AUTO_REPEAT_INTERVAL = 0.045;

// NEXT に表示する数
export const NEXT_COUNT = 3;

// タブ復帰時などにフレーム間隔が空いても、まとめて進みすぎないようにする上限（秒）
export const MAX_FRAME_DELTA = 0.1;

// 演出の長さ（秒）
export const LINE_FLASH_DURATION = 0.3;
export const LOCK_FLASH_DURATION = 0.15;
export const POPUP_LIFETIME = 1.0;
export const SHAKE_DURATION = 0.25;
// ハードドロップ: 落ちた跡の光が消えるまで（秒）と、盤面が沈み込む長さ（秒）・深さ（論理座標の px。1マス 24）
export const DROP_TRAIL_DURATION = 0.2;
export const DROP_BUMP_DURATION = 0.14;
export const DROP_BUMP_STRENGTH = 4;
// ラインを消したとき: 消えた段が光ってから、上の段が落ちてくるまで（秒）と、落ちてくる長さ（秒）
export const LINE_FALL_DELAY = 0.1;
export const LINE_FALL_DURATION = 0.14;

// 盤面の大きさ: 画面の残りの高さと幅から、1マスがいちばん大きくなる配置（HOLD・NEXT を横に置く / 上に置く）を選ぶ。
// 盤面の枠の下に空けておく高さ（px）。スマホは操作ボタン（間を含む）、PC は操作の説明文のぶん
export const BELOW_BOARD_TOUCH = 84;
export const BELOW_BOARD_POINTER = 64;
// 1マスの大きさの上限（px）。大きな画面で盤面が大きくなりすぎないようにする
export const MAX_CELL_PX = 40;

// 配色（Tailwind の色に合わせる）
export const PIECE_COLORS: Record<PieceType, string> = {
  I: "#22d3ee", // cyan-400
  O: "#facc15", // yellow-400
  T: "#a855f7", // purple-500
  S: "#22c55e", // green-500
  Z: "#ef4444", // red-500
  J: "#3b82f6", // blue-500
  L: "#f97316", // orange-500
};

export const COLORS = {
  panel: "#f1f5f9", // slate-100
  board: "#1e293b", // slate-800
  grid: "#334155", // slate-700
  label: "#64748b", // slate-500
  text: "#0f172a", // slate-900
  over: "#64748b", // slate-500
  highlight: "rgba(255, 255, 255, 0.35)",
  shadow: "rgba(15, 23, 42, 0.25)",
  flash: "#ffffff",
  popup: "#ffffff",
  popupAccent: "#facc15", // yellow-400
};
