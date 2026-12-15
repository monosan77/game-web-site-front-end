// まねっこリズムの調整用の値

// 1小節を 16 に分けた位置（16分音符）にノーツを置く
export const SLOTS = 16;

// ライフ。まねできなかったフレーズ（1つでも MISS）ごとに1つ減る
export const LIVES = 3;

// 何フレーズごとにレベルが上がるか
export const PHRASES_PER_LEVEL = 4;
// レベルの上限（難しさと点の倍率はここで止まる）
export const MAX_LEVEL = 20;

// 点数: 1音ごとに PERFECT / GREAT の点 × レベル。まねできたら CLEAR_BONUS × レベル、全部 PERFECT ならさらに PERFECT_BONUS × レベル
export const PERFECT_POINTS = 100;
export const GREAT_POINTS = 50;
export const CLEAR_BONUS = 200;
export const PERFECT_BONUS = 200;

// 最初のテンポ（BPM）と、レベルごとに足す分・上限
export const BPM_FIRST = 90;
export const BPM_STEP = 5;
export const BPM_MAX = 160;

// このレベルから、お手本のノーツを画面に残さない（音を聞いて覚える）
export const EARS_ONLY_LEVEL = 5;

// 演出の時間（ms）
// フレーズの結果（いいね・ざんねん）を出しておく時間
export const RESULT_MS = 1200;
// 終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 1800;

// パッドの色・名前・キー
export const PADS = [
  { name: "ドン", color: "#f43f5e", keys: ["f", "F", "d", "D", "ArrowLeft"], keyLabel: "F" },
  { name: "カッ", color: "#0ea5e9", keys: ["j", "J", "k", "K", "ArrowRight"], keyLabel: "J" },
] as const;

export const TEACHER_COLOR = "#f59e0b";
