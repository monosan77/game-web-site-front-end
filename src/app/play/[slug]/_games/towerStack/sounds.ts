// タワー積みの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 置いた「トン」。高く積むほど少しずつ高い音
export function playPlace(floor: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 180 + Math.min(floor, 60) * 4;
  playTone(ctx, { frequency: base, at: now, duration: 0.08, volume: 0.2, type: "triangle" });
  playTone(ctx, { frequency: base * 2, at: now, duration: 0.03, volume: 0.05, type: "square" });
}

// PERFECT の「キン」。連続するほど音階が上がる
export function playPerfect(chain: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const frequency = scale[Math.min(chain, scale.length) - 1];
  playTone(ctx, { frequency, at: now, duration: 0.14, volume: 0.12, type: "triangle" });
  playTone(ctx, { frequency: frequency * 2, at: now + 0.04, duration: 0.12, volume: 0.05, type: "sine" });
}

// 外して落ちる「ヒュー」
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 349.23, 261.63, 196].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.12, duration: 0.18, volume: 0.1, type: "triangle" });
  });
}
