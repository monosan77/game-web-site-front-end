// 道路わたりの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import type { DeathCause } from "@/app/play/[slug]/_games/roadCrossing/logic";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 跳ねた「ぴょん」
export function playHop() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 520, at: now, duration: 0.04, volume: 0.04, type: "triangle" });
  playTone(ctx, { frequency: 780, at: now + 0.03, duration: 0.05, volume: 0.035, type: "triangle" });
}

// 木にぶつかって進めない
export function playBlocked() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 160, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "square" });
}

// コイン
export function playCoin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 987.77, at: now, duration: 0.06, volume: 0.06, type: "square" });
  playTone(ctx, { frequency: 1318.51, at: now + 0.06, duration: 0.16, volume: 0.06, type: "square" });
}

// 電車が来る前の鐘「カンカン」
export function playBell() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    playTone(ctx, { frequency: 1480, at: now + i * 0.28, duration: 0.12, volume: 0.05, type: "square" });
  }
}

// やられた
export function playDie(cause: DeathCause) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (cause === "water" || cause === "swept") {
    // ぽちゃん
    playTone(ctx, { frequency: 900, at: now, duration: 0.08, volume: 0.07, type: "sine" });
    playTone(ctx, { frequency: 300, at: now + 0.06, duration: 0.25, volume: 0.07, type: "sine" });
  } else {
    playTone(ctx, { frequency: 140, at: now, duration: 0.25, volume: 0.12, type: "square" });
    playTone(ctx, { frequency: 90, at: now + 0.05, duration: 0.3, volume: 0.1, type: "triangle" });
  }
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.35 + i * 0.16, duration: 0.22, volume: 0.08, type: "triangle" });
  });
}
