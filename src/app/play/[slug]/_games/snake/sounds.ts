// スネークの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// エサを食べたときの音階（ドレミソラの繰り返し）。ステージの中で食べるほど高くなる
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 曲がったときの小さな「コッ」
export function playTurn() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 330, at: ctx.currentTime, duration: 0.03, volume: 0.04, type: "triangle" });
}

// エサを食べたときの「パクッ」。countInStage はステージの中で何個目か（0始まり）
export function playEat(countInStage: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = SCALE[Math.min(countInStage, SCALE.length - 1)];
  playTone(ctx, { frequency, at: now, duration: 0.08, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: frequency * 1.5, at: now + 0.05, duration: 0.1, volume: 0.07, type: "triangle" });
  playNoise(ctx, { at: now, duration: 0.05, volume: 0.05, filter: "bandpass", frequency: 2500, q: 2 });
}

// 次のステージに進んだときのファンファーレと、障害物の予告の「ピッピッ」
export function playStageUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.1;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.2, volume: 0.08, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at: now + i * 0.08, duration: 0.06, volume: 0.02, type: "square" });
  });
  const warn = now + 0.6;
  for (let i = 0; i < 2; i++) {
    playTone(ctx, { frequency: 988, at: warn + i * 0.18, duration: 0.07, volume: 0.05, type: "square" });
  }
}

// ぶつかったときの「ドン」と下がる音
export function playCrash() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.25, volume: 0.25, filter: "lowpass", frequency: 600 });
  playTone(ctx, { frequency: 90, at: now, duration: 0.2, volume: 0.25, type: "triangle" });
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.3 + i * 0.16, duration: 0.22, volume: 0.09, type: "triangle" });
  });
}
