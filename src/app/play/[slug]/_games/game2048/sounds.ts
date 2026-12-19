// 2048 の効果音（Web Audio で作る）。動いた音はノイズで「スッ」、合体は数字が大きいほど高い音。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 合体の音階（ドレミソラの繰り返し）。4 で1つ目、8 で2つ目…と、数字が倍になるごとに1つ上がる
const SCALE = [
  392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02,
];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// タイルが動いた（合体なし）
export function playSlide() {
  const ctx = context();
  if (!ctx) return;
  playNoise(ctx, { at: ctx.currentTime, duration: 0.07, volume: 0.08, filter: "bandpass", frequency: 900, q: 0.8 });
}

// 合体した。value はこの手でできた一番大きな数字、count は合体した数
export function playMerge(value: number, count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.08;
  const step = Math.min(Math.max(Math.log2(value) - 2, 0), SCALE.length - 1);
  const frequency = SCALE[step];
  playNoise(ctx, { at: ctx.currentTime, duration: 0.06, volume: 0.06, filter: "bandpass", frequency: 900, q: 0.8 });
  playTone(ctx, { frequency, at: now, duration: 0.16, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: frequency * 2, at: now, duration: 0.08, volume: 0.03, type: "sine" });
  if (count >= 2) {
    playTone(ctx, { frequency: frequency * 1.25, at: now + 0.05, duration: 0.14, volume: 0.06, type: "triangle" });
  }
  // 128 以上は、きらめきを足す
  if (value >= 128) {
    [2, 2.5, 3].forEach((ratio, i) => {
      playTone(ctx, {
        frequency: frequency * ratio,
        at: now + 0.08 + i * 0.05,
        duration: 0.1,
        volume: 0.03,
        type: "sine",
      });
    });
  }
}

// 2048 に到達した
export function playWin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.2;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.4, volume: 0.08, type: "triangle" });
  });
  [1046.5, 1318.51, 1567.98].forEach((frequency) => {
    playTone(ctx, { frequency, at: now + 0.45, duration: 0.9, volume: 0.05, type: "triangle" });
  });
}

// 動かせなくなった
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.15;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.22, volume: 0.1, type: "triangle" });
  });
}
