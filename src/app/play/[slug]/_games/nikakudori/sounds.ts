// 二角取りの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 牌を選んだ
export function playSelect() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1046.5, at: ctx.currentTime, duration: 0.04, volume: 0.04, type: "triangle" });
}

// ペアを消した。残りが少ないほど音を高くする（progress: 0 → 1）
export function playMatch(progress: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 660 * 2 ** (progress * 0.75);
  playTone(ctx, { frequency: base, at: now, duration: 0.07, volume: 0.06, type: "triangle" });
  playTone(ctx, { frequency: base * 1.5, at: now + 0.06, duration: 0.12, volume: 0.06, type: "triangle" });
}

// ミス
export function playMistake() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.12, volume: 0.08, type: "square" });
  playTone(ctx, { frequency: 185, at: now + 0.1, duration: 0.16, volume: 0.08, type: "square" });
}

// ヒント
export function playHint() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 988].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.1, volume: 0.05, type: "sine" });
  });
}

// 手詰まりでシャッフルした
export function playShuffle() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 440, 587.33, 493.88, 659.25].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.06, volume: 0.05, type: "triangle" });
  });
}

// クリア
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: i === 4 ? 0.6 : 0.16, volume: 0.09, type: "triangle" });
  });
}
