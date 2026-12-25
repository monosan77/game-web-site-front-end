// スライドパズルの効果音（Web Audio）。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// パネルがすべって止まる「コトッ」（動いた数が多いほど少し重い）
export function playSlide(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.06, volume: 0.05, filter: "bandpass", frequency: 1800, q: 1.2 });
  playTone(ctx, {
    frequency: 520 - Math.min(count, 4) * 40,
    at: now + 0.07,
    duration: 0.05,
    volume: 0.07,
    type: "triangle",
  });
}

// 動かせないところを押した
export function playBlocked() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 180, at: ctx.currentTime, duration: 0.06, volume: 0.04, type: "sine" });
}

// そろった
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523, 659, 784, 1047, 1319].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: i === 4 ? 0.7 : 0.18, volume: 0.07, type: "triangle" });
  });
  [1568, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.5 + i * 0.07, duration: 0.5, volume: 0.03, type: "sine" });
  });
}
