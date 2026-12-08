// ミニゴルフの効果音（Web Audio で作る音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 打った音。強いほど高く大きい
export function playPutt(power: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    frequency: 900 + power * 500,
    at: now,
    duration: 0.05,
    volume: 0.05 + power * 0.06,
    type: "triangle",
  });
  playTone(ctx, { frequency: 180, at: now, duration: 0.04, volume: 0.05, type: "square" });
}

export function playWall(impact: number) {
  const ctx = context();
  if (!ctx) return;
  const volume = Math.min(0.08, 0.015 + impact / 9000);
  playTone(ctx, { frequency: 420, at: ctx.currentTime, duration: 0.04, volume, type: "square" });
}

export function playLip() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 260, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "triangle" });
}

// カップイン。打数が少ないほど長いメロディ
export function playCup(good: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 330, at: now, duration: 0.08, volume: 0.08, type: "triangle" });
  playTone(ctx, { frequency: 220, at: now + 0.06, duration: 0.1, volume: 0.08, type: "triangle" });
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51].slice(0, 2 + good);
  notes.forEach((frequency, i) => {
    playTone(ctx, {
      frequency,
      at: now + 0.2 + i * 0.08,
      duration: i === notes.length - 1 ? 0.3 : 0.1,
      volume: 0.07,
      type: "square",
    });
  });
}

export function playOut() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 311.13, 233.08].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.14, duration: 0.2, volume: 0.08, type: "triangle" });
  });
}

// 水に落ちた音（下がっていく泡の音）
export function playSplash() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [660, 520, 400, 300].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.06, volume: 0.05, type: "sine" });
  });
}

export function playBumper() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 740, at: now, duration: 0.05, volume: 0.06, type: "square" });
  playTone(ctx, { frequency: 1110, at: now + 0.04, duration: 0.06, volume: 0.05, type: "square" });
}

// ワープ（上がっていく音）
export function playWarp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 587.33, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.04, duration: 0.05, volume: 0.04, type: "triangle" });
  });
}
