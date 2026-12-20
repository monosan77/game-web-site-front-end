// まわるリズムの調整用の値

// ライフ（ハート）。印を1つ逃すごとに1つ減る。RECOVER_COMBO コンボごとに1つ戻る（LIVES まで）
export const LIVES = 5;
export const RECOVER_COMBO = 16;

// 何周（小節）ごとにレベルが上がるか
export const BARS_PER_LEVEL = 4;
// レベルの上限（難しさと点の倍率はここで止まる）
export const MAX_LEVEL = 20;

// 点数: 1音ごとに PERFECT / GREAT の点 × レベル × コンボ倍率
export const PERFECT_POINTS = 10;
export const GREAT_POINTS = 5;
// コンボ倍率: COMBO_STEP コンボごとに MULTIPLIER_STEP 上がる（MULTIPLIER_MAX まで）。逃す・空振りで 1.0 に戻る
export const COMBO_STEP = 10;
export const MULTIPLIER_STEP = 0.1;
export const MULTIPLIER_MAX = 2;

// 最初のテンポ（BPM）と、レベルごとに足す分・上限
export const BPM_FIRST = 90;
export const BPM_STEP = 5;
export const BPM_MAX = 160;

// 演出の時間（ms）
// 終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 1800;
// たたいた・逃した印の光が消えるまで
export const FLASH_MS = 450;

// パッドの色・名前・キー（内側の輪がドン、外側の輪がカッ）
export const PADS = [
  { name: "ドン", ring: "内側", color: "#f43f5e", keys: ["f", "F", "d", "D", "ArrowLeft"], keyLabel: "F" },
  { name: "カッ", ring: "外側", color: "#0ea5e9", keys: ["j", "J", "k", "K", "ArrowRight"], keyLabel: "J" },
] as const;
