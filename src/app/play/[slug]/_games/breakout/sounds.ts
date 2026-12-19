// ブロック崩しの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// ブロックを壊したときの音階（ドレミソラの繰り返し）。コンボが続くほど高くなる
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 発射の「シュッ」
export function playLaunch() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 440, at: now, duration: 0.06, volume: 0.06, type: "triangle" });
  playTone(ctx, { frequency: 880, at: now + 0.04, duration: 0.08, volume: 0.05, type: "triangle" });
}

// パドルで打ち返した「ポン」
export function playPaddle() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 262, at: ctx.currentTime, duration: 0.07, volume: 0.14, type: "triangle" });
}

// ブロックを壊した「カン」。combo は今のコンボ数（1始まり）
export function playBreak(combo: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = SCALE[Math.min(Math.max(combo - 1, 0), SCALE.length - 1)];
  playTone(ctx, { frequency, at: now, duration: 0.09, volume: 0.09, type: "square" });
  playTone(ctx, { frequency: frequency * 2, at: now, duration: 0.05, volume: 0.03, type: "triangle" });
}

// 硬いブロックにひびが入った「ゴン」
export function playHardHit() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 180, at: now, duration: 0.08, volume: 0.14, type: "square" });
  playNoise(ctx, { at: now, duration: 0.06, volume: 0.06, filter: "bandpass", frequency: 1800, q: 4 });
}

// 爆弾の「ドーン」
export function playExplosion() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.4, volume: 0.3, filter: "lowpass", frequency: 900 });
  playTone(ctx, { frequency: 70, at: now, duration: 0.3, volume: 0.25, type: "triangle" });
}

// アイテムを取った「キラリン」
export function playItem() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [783.99, 1046.5, 1318.51, 1567.98].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.12, volume: 0.07, type: "triangle" });
  });
}

// ボールを落とした下がる音
export function playLifeLost() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 349.23, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.1, duration: 0.14, volume: 0.1, type: "square" });
  });
}

// ステージクリアのファンファーレ
export function playStageClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    const at = now + i * 0.09;
    playTone(ctx, { frequency, at, duration: i === 4 ? 0.5 : 0.18, volume: 0.09, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at, duration: 0.06, volume: 0.02, type: "square" });
  });
  playNoise(ctx, { at: now + 0.36, duration: 0.5, volume: 0.05, filter: "highpass", frequency: 6000 });
}

// ライフがなくなったときの音
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.35;
  [392, 329.63, 261.63, 196].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.18, duration: 0.24, volume: 0.1, type: "triangle" });
  });
}
