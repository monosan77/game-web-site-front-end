// ナンプレの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 正しい数字を入れた
export function playPlace() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 880, at: ctx.currentTime, duration: 0.06, volume: 0.06, type: "triangle" });
}

// メモを書いた・消した
export function playMemo() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1320, at: ctx.currentTime, duration: 0.03, volume: 0.03, type: "triangle" });
}

// 間違えた
export function playMistake() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.12, volume: 0.08, type: "square" });
  playTone(ctx, { frequency: 185, at: now + 0.1, duration: 0.16, volume: 0.08, type: "square" });
}

// 行・列・ブロックがそろった
export function playUnit() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.12, volume: 0.06, type: "triangle" });
  });
}

// クリアの「タラララーン」
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: i === 4 ? 0.6 : 0.16, volume: 0.09, type: "triangle" });
  });
}
