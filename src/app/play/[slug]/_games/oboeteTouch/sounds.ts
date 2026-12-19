// おぼえてタッチの効果音（Web Audio の澄んだ音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// ペンタトニック（ド・レ・ミ・ソ・ラ）を上へ
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];

// マスが光る「シャラン」
export function playShow(lit: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const count = Math.min(5, lit);
  for (let i = 0; i < count; i++) {
    playTone(ctx, { frequency: SCALE[i * 2], at: now + i * 0.04, duration: 0.5, volume: 0.05, type: "sine" });
  }
}

// 当たり。当てた数が増えるほど高くなる
export function playHit(index: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = SCALE[Math.min(index, SCALE.length - 1)];
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.18, volume: 0.1, type: "triangle" });
}

// ミスの「ボン」
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 220, at: now, duration: 0.18, volume: 0.1, type: "sawtooth" });
  playTone(ctx, { frequency: 147, at: now + 0.12, duration: 0.3, volume: 0.1, type: "sawtooth" });
}

// クリアの和音
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1047, 1319, 1568, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: 0.35, volume: 0.06, type: "sine" });
  });
}

// 終わりの音
export function playOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [659, 523, 392].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.18, duration: 0.3, volume: 0.08, type: "triangle" });
  });
}
