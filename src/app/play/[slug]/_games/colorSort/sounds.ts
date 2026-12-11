// 色水わけの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// ビンを持ち上げた「コッ」
export function playSelect() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 660, at: ctx.currentTime, duration: 0.05, volume: 0.1, type: "triangle" });
}

// 注げないビンを選んだ「ブッ」
export function playInvalid() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 150, at: ctx.currentTime, duration: 0.12, volume: 0.1, type: "square" });
}

// 注ぐ「トポポ」。量が多いほど長く鳴る
export function playPour(amount: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.12;
  for (let i = 0; i < amount * 2 + 1; i++) {
    playTone(ctx, { frequency: 380 + i * 45, at: now + i * 0.06, duration: 0.06, volume: 0.08, type: "sine" });
  }
}

// 1色そろった「キラン」
export function playComplete() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.3;
  playTone(ctx, { frequency: 1046.5, at: now, duration: 0.12, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: 1568, at: now + 0.07, duration: 0.18, volume: 0.07, type: "triangle" });
}

// ステージクリアのファンファーレ
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.35;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: 0.2, volume: 0.12, type: "triangle" });
  });
}

// 1手もどす「シュッ」
export function playUndo() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 520, at: now, duration: 0.05, volume: 0.08, type: "sine" });
  playTone(ctx, { frequency: 390, at: now + 0.05, duration: 0.06, volume: 0.08, type: "sine" });
}

// 時間切れ
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.24, volume: 0.12, type: "triangle" });
  });
}

// 残り時間が少ないときの「ピッ」
export function playTick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 880, at: ctx.currentTime, duration: 0.04, volume: 0.06, type: "square" });
}
