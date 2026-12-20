// そだつバンドの調整用の値

// 1曲の長さ（小節）とテンポ
export const SONG_BARS = 64;
export const BPM = 104;

// 曲の流れ（小節の範囲）。後ろほど音が多く、細かくなる
export const SECTIONS = [
  { name: "イントロ", from: 0, to: 4 },
  { name: "Aメロ", from: 4, to: 20 },
  { name: "Bメロ", from: 20, to: 36 },
  { name: "サビ", from: 36, to: 52 },
  { name: "ラストサビ", from: 52, to: 60 },
  { name: "エンディング", from: 60, to: 64 },
] as const;

// バンドの段階（1〜6）。段階が上がるたびに、次の小節から楽器が1つ加わる
export const STAGES = ["キック", "ハイハット", "ベース", "ピアノ", "メロディー", "キラキラ"] as const;
export const MAX_STAGE = STAGES.length;

// そだちゲージ: たたくと増え、GROW_POINTS たまると段階が1つ上がる。
// 逃すと MISS_DROP、音のないところをたたくと EMPTY_DROP 減り、0 より下になると段階が1つ下がる
export const GROW_POINTS = 16;
export const PERFECT_GROW = 2;
export const GREAT_GROW = 1;
export const MISS_DROP = 4;
export const EMPTY_DROP = 2;

// 点数: 1音ごとに PERFECT / GREAT の点 × 今の段階
export const PERFECT_POINTS = 100;
export const GREAT_POINTS = 50;

// ノーツが上から落ちてきて、判定の線に着くまで（拍）
export const FALL_BEATS = 3;

// 演出の時間（ms）
export const FLASH_MS = 350;
// 曲が終わってから結果を出すまで
export const GAME_OVER_DELAY_MS = 3000;

// 3つのパッド（低・中・高）。たたくと、その小節の和音の 根音・3度・5度 がマリンバで鳴る
export const LANES = [
  { name: "低", color: "#f97316", keys: ["f", "F", "ArrowLeft"], keyLabel: "F" },
  { name: "中", color: "#22c55e", keys: ["j", "J", "ArrowDown"], keyLabel: "J" },
  { name: "高", color: "#8b5cf6", keys: ["k", "K", "ArrowRight"], keyLabel: "K" },
] as const;
