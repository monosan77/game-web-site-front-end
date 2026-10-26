// 合計金額の上限（円）
export const MAX_TOTAL = 10_000_000;
// 人数の範囲
export const PEOPLE_RANGE = { min: 2, max: 50 };

// 端数の単位（円）
export const ROUNDING_UNITS = [1, 10, 100, 500, 1000];

// 多め・少なめに払う人の差額（円）: 最初の値と上限
export const DEFAULT_MORE_DIFF = 1000;
export const DEFAULT_LESS_DIFF = 500;
export const MAX_DIFF = 100_000;

export const STORAGE_KEY = "playhub:warikan:settings";
