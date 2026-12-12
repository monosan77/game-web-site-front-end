// ビリヤードの効果音（Web Audio で作る音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

const volumeFor = (impact: number, max: number) => Math.min(max, 0.02 + (impact / 1500) * max);

// キューで突いた
export function playShot(power: number) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 180, at: ctx.currentTime, duration: 0.05, volume: 0.05 + power * 0.08, type: "triangle" });
}

// 玉どうしが当たった（カチッ）
export function playClack(impact: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const volume = volumeFor(impact, 0.14);
  playTone(ctx, { frequency: 2400, at: now, duration: 0.025, volume, type: "square" });
  playTone(ctx, { frequency: 1600, at: now, duration: 0.04, volume: volume * 0.6, type: "triangle" });
}

// クッションに当たった（ドン）
export function playCushion(impact: number) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 110, at: ctx.currentTime, duration: 0.08, volume: volumeFor(impact, 0.1), type: "sine" });
}

// ポケットに落ちた（ゴトン）
export function playPocket() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 220, at: now, duration: 0.07, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: 140, at: now + 0.07, duration: 0.12, volume: 0.09, type: "sine" });
}

// 落として点が入った（倍率が高いほど高い音）
export function playScore(multiplier: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 523.25 * 2 ** ((multiplier - 1) / 6);
  [1, 1.25, 1.5].forEach((ratio, i) => {
    playTone(ctx, { frequency: base * ratio, at: now + i * 0.06, duration: 0.1, volume: 0.06, type: "triangle" });
  });
}

// ミス（ファウル）
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.12, volume: 0.08, type: "square" });
  playTone(ctx, { frequency: 165, at: now + 0.1, duration: 0.18, volume: 0.08, type: "square" });
}

// ラッククリア
export function playRack() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: i === 4 ? 0.6 : 0.16, volume: 0.09, type: "triangle" });
  });
}
