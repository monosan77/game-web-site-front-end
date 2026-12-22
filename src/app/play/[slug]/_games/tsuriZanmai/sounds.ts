// つりざんまいの効果音（Web Audio の水っぽい音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// しかけを投げた「ポチャン」
export function playCast() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 900, at: now, duration: 0.05, volume: 0.06, type: "sine" });
  playTone(ctx, { frequency: 420, at: now + 0.04, duration: 0.14, volume: 0.08, type: "sine" });
}

// フェイントの「ちょん」
export function playNibble() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 520, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "sine" });
}

// うきが沈んだ「ピコン」
export function playBite() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 1175, at: now, duration: 0.07, volume: 0.1, type: "square" });
  playTone(ctx, { frequency: 1568, at: now + 0.07, duration: 0.1, volume: 0.1, type: "square" });
}

// 合わせた「グイッ」
export function playHook() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 220, at: now, duration: 0.08, volume: 0.1, type: "sawtooth" });
  playTone(ctx, { frequency: 330, at: now + 0.06, duration: 0.1, volume: 0.08, type: "sawtooth" });
}

// リールの「カリカリ」（張りが強いほど高い）
export function playClick(tension: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = 1800 + tension * 14;
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.012, volume: 0.03, type: "square" });
}

// 糸が切れた「プツン」
export function playSnap() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 2400, at: now, duration: 0.03, volume: 0.1, type: "square" });
  playTone(ctx, { frequency: 180, at: now + 0.03, duration: 0.25, volume: 0.08, type: "triangle" });
}

// 逃げられた・早すぎた
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 392, at: now, duration: 0.12, volume: 0.07, type: "triangle" });
  playTone(ctx, { frequency: 294, at: now + 0.12, duration: 0.2, volume: 0.07, type: "triangle" });
}

// 釣れた（大物ほど長い）
export function playCatch(big: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = big ? [523, 659, 784, 1047, 1319] : [659, 880, 1047];
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.18, volume: 0.08, type: "triangle" });
  });
}

// 残りわずかの「ピッ」
export function playTick(high = false) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: high ? 1760 : 880, at: ctx.currentTime, duration: 0.07, volume: 0.07, type: "sine" });
}

// タイムアップ
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 1047, at: now, duration: 0.4, volume: 0.09, type: "square" });
  playTone(ctx, { frequency: 784, at: now + 0.4, duration: 0.5, volume: 0.07, type: "triangle" });
}
