// ことばさがしの効果音（Web Audio のやわらかい音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// なぞって1マス進んだ「ポッ」
export function playTrace(length: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = 600 * 2 ** (Math.min(length, 10) / 12);
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.03, volume: 0.04, type: "sine" });
}

// 見つけた「キラリン」
export function playFound() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 1047, 1319].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.18, volume: 0.08, type: "triangle" });
  });
}

// はずれの「ポコッ」
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 260, at: ctx.currentTime, duration: 0.12, volume: 0.07, type: "triangle" });
}

// クリアのファンファーレ
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523, 659, 784, 1047, 784, 1047].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: i === 5 ? 0.4 : 0.12, volume: 0.07, type: "square" });
  });
}

// 残りわずかの「ピッ」
export function playTick(high = false) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: high ? 1568 : 988, at: ctx.currentTime, duration: 0.07, volume: 0.07, type: "sine" });
}

// 時間切れ
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 659, 523, 392].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.15, duration: 0.25, volume: 0.08, type: "triangle" });
  });
}
