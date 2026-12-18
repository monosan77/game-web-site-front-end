// 計算ラッシュの効果音（Web Audio の軽い電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// キーを押した「ポッ」
export function playKey() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1200, at: ctx.currentTime, duration: 0.025, volume: 0.05, type: "sine" });
}

// 正解の「ピンポン」。連続正解が続くほど少し高い
export function playCorrect(combo: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const up = 2 ** (Math.min(combo, 12) / 24);
  playTone(ctx, { frequency: 988 * up, at: now, duration: 0.09, volume: 0.12, type: "sine" });
  playTone(ctx, { frequency: 1319 * up, at: now + 0.08, duration: 0.16, volume: 0.12, type: "sine" });
}

// まちがいの「ブッ」
export function playWrong() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 180, at: now, duration: 0.22, volume: 0.1, type: "square" });
}

// レベルが上がった「タラララン」
export function playLevelUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 988, 1175, 1568].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.12 + i * 0.06, duration: 0.12, volume: 0.07, type: "triangle" });
  });
}

// カウントと、残りわずかの「ピッ」
export function playTick(high = false) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: high ? 1760 : 880, at: ctx.currentTime, duration: 0.08, volume: 0.08, type: "square" });
}

// タイムアップの「ピーー」
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 1047, at: now, duration: 0.5, volume: 0.1, type: "square" });
  playTone(ctx, { frequency: 784, at: now + 0.5, duration: 0.6, volume: 0.08, type: "triangle" });
}
