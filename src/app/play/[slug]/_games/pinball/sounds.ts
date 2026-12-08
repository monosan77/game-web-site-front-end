// ピンボールの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

export function playFlip() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 160, at: ctx.currentTime, duration: 0.04, volume: 0.06, type: "square" });
}

export function playBumper(index: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = [880, 988, 1175][index % 3];
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.08, volume: 0.07, type: "square" });
}

export function playSling() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 660, at: ctx.currentTime, duration: 0.05, volume: 0.05, type: "triangle" });
}

export function playTarget(allDown: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (!allDown) {
    playTone(ctx, { frequency: 523.25, at: now, duration: 0.07, volume: 0.06, type: "triangle" });
    return;
  }
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.12, volume: 0.07, type: "triangle" });
  });
}

export function playLane() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1568, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "sine" });
}

export function playMultiplier() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [783.99, 987.77, 1174.66, 1567.98].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: i === 3 ? 0.4 : 0.12, volume: 0.08, type: "square" });
  });
}

export function playLaunch(power: number) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 220 + power * 220, at: ctx.currentTime, duration: 0.12, volume: 0.07, type: "sawtooth" });
}

export function playSave() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [659.25, 880].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.14, volume: 0.07, type: "triangle" });
  });
}

export function playDrain() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 311.13, 233.08].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.14, duration: 0.2, volume: 0.09, type: "triangle" });
  });
}

export function playSpinner() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 2093, at: ctx.currentTime, duration: 0.02, volume: 0.025, type: "square" });
}

export function playHole() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 392, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.1, volume: 0.07, type: "triangle" });
  });
}

export function playEject() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 330, at: ctx.currentTime, duration: 0.1, volume: 0.06, type: "sawtooth" });
}

export function playMultiball() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: i === 6 ? 0.45 : 0.1, volume: 0.08, type: "square" });
  });
}

export function playJackpot() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: i === 3 ? 0.35 : 0.08, volume: 0.08, type: "square" });
  });
}

export function playItemSpawn() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1318.51, 1760].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: 0.1, volume: 0.04, type: "sine" });
  });
}

// 何回も当てるアイテムに当たった（ひびが入る音）
export function playItemHit() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.06, volume: 0.08, type: "square" });
  playTone(ctx, { frequency: 1480, at: now + 0.01, duration: 0.05, volume: 0.04, type: "square" });
}

export function playItemGet() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1174.66, 1760].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.1, volume: 0.07, type: "triangle" });
  });
}
