// 五目並べの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 石を置く「パチッ」。白（CPU・後手）は少し低い音
export function playPlace(white: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = white ? 190 : 240;
  playTone(ctx, { frequency: base, at: now, duration: 0.09, volume: 0.22, type: "triangle" });
  playTone(ctx, { frequency: base * 4, at: now, duration: 0.03, volume: 0.07, type: "square" });
}

// タッチで仮に置いたときの小さな「ポッ」
export function playPreview() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 660, at: ctx.currentTime, duration: 0.04, volume: 0.05, type: "triangle" });
}

// 勝ったときのファンファーレ
export function playWin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.1, duration: i === 3 ? 0.5 : 0.16, volume: 0.1, type: "triangle" });
  });
}

// 引き分けの「ポーン」
export function playDraw() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 587.33, at: now, duration: 0.3, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: 587.33, at: now + 0.32, duration: 0.3, volume: 0.08, type: "triangle" });
}

// 負けたときの下がる音
export function playLose() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.24, volume: 0.1, type: "triangle" });
  });
}
