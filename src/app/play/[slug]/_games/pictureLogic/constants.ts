// イラストロジックの調整できる値

export type SizeInfo = {
  size: number;
  name: string;
  // 点の段。rank × BASE_POINTS が、解けばかならず入る点
  rank: number;
  // タイムの点が 0 になる秒数（間違いの足し分を含む）。これより遅くても大きさの点は入る
  targetSeconds: number;
  // 数字の欄の幅（マス何個ぶんか）。いちばん数字の多い列が入る大きさ
  hintSpan: number;
};

export const SIZES: SizeInfo[] = [
  { size: 5, name: "かんたん", rank: 1, targetSeconds: 180, hintSpan: 1.6 },
  { size: 8, name: "ふつう", rank: 2, targetSeconds: 480, hintSpan: 2.2 },
  { size: 10, name: "むずかしい", rank: 3, targetSeconds: 900, hintSpan: 2.6 },
];

// 大きさ1段ぶんの点。段ごとに点の範囲を分け、大きい絵を解いた人がかならず上の順位になる
export const BASE_POINTS = 10000;
// タイムの点の最大（1段ぶんの点より小さくする）
export const MAX_TIME_POINTS = 9999;
// 塗り間違い1回で足す秒数
export const MISTAKE_PENALTY_SECONDS = 30;
// 続けて出ないように覚えておく、最近出た絵の数（大きさごと）
export const RECENT_LIMIT = 12;
// 完成した絵を見せてから結果を出すまで（ms）
export const CLEAR_DELAY_MS = 3600;

export const SIZE_STORAGE_KEY = "pikopla:picture-logic:size";
export const RECENT_STORAGE_KEY = "pikopla:picture-logic:recent";

// 完成したときの色（pictures.ts の文字）
export const PALETTE: Record<string, string> = {
  r: "#ef4444",
  o: "#fb923c",
  y: "#facc15",
  g: "#4ade80",
  d: "#15803d",
  b: "#3b82f6",
  s: "#7dd3fc",
  v: "#a78bfa",
  p: "#f9a8d4",
  n: "#92400e",
  t: "#e0b080",
  e: "#94a3b8",
  k: "#334155",
  w: "#ffffff",
};
// 完成した絵の背景
export const PICTURE_BACKGROUND = "#fef9ec";
