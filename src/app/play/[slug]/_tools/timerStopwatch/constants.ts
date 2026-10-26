// タイマーのプリセット（分）
export const TIMER_PRESETS_MINUTES = [1, 3, 5, 10, 15, 30];
// 最初に開いたときのタイマーの長さ（ms）
export const DEFAULT_TIMER_MS = 3 * 60 * 1000;
// 自由入力できる分の上限
export const MAX_TIMER_MINUTES = 999;

// 表示を更新する間隔（ms）。ストップウォッチの 1/100 秒が滑らかに見える程度
export const TICK_MS = 33;

// このブラウザに覚えておくときのキー
export const STORAGE_KEYS = {
  tab: "playhub:timer-stopwatch:tab",
  timer: "playhub:timer-stopwatch:timer",
  stopwatch: "playhub:timer-stopwatch:stopwatch",
};
