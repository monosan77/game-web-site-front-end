// 色ハンマーもぐらたたきの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 叩けた「ポコッ」。コンボの倍率が高いほど少し高い音
export function playHit(rate: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 330 * (1 + (rate - 1) * 0.25);
  playTone(ctx, { frequency: base, at: now, duration: 0.07, volume: 0.2, type: "square" });
  playTone(ctx, { frequency: base * 1.5, at: now + 0.05, duration: 0.08, volume: 0.1, type: "triangle" });
}

// 虹もぐらの「キラキラ」
export function playRainbow() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 988, 1175, 1568].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.1, volume: 0.08, type: "triangle" });
  });
}

// 違う色で叩いた「ブブー」
export function playWrong() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 140, at: now, duration: 0.12, volume: 0.14, type: "sawtooth" });
  playTone(ctx, { frequency: 120, at: now + 0.14, duration: 0.16, volume: 0.14, type: "sawtooth" });
}

// 爆弾の「ドカン」
export function playBoom() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [120, 90, 60].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.18, volume: 0.2, type: "sawtooth" });
  });
}

// 逃がした「ヒュッ」
export function playEscape() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 520, at: now, duration: 0.06, volume: 0.07, type: "triangle" });
  playTone(ctx, { frequency: 360, at: now + 0.06, duration: 0.08, volume: 0.07, type: "triangle" });
}

// ハンマーの色を変えた「カチッ」
export function playSwitch(color: number) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, {
    frequency: [660, 740, 880][color],
    at: ctx.currentTime,
    duration: 0.03,
    volume: 0.06,
    type: "square",
  });
}

// ゲーム終了の下がる音
export function playOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.24, volume: 0.1, type: "triangle" });
  });
}
