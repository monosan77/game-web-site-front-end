// エンドレスジャンプの効果音（Web Audio で作る）。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import type { MissCause } from "@/app/play/[slug]/_games/endlessJump/logic";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// ジャンプの「ピョン」（上がっていく短い音）。二段ジャンプは高い音
export function playJump(double: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = double ? 660 : 440;
  [1, 1.26, 1.5].forEach((ratio, i) => {
    playTone(ctx, { frequency: base * ratio, at: now + i * 0.025, duration: 0.05, volume: 0.05, type: "square" });
  });
}

// 着地の「トッ」。高いところから落ちたほど強く
export function playLand(impact: number) {
  const ctx = context();
  if (!ctx) return;
  const strength = Math.min(1, impact / 1200);
  if (strength < 0.35) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.06, volume: 0.12 * strength, filter: "lowpass", frequency: 700 });
  playTone(ctx, { frequency: 150, at: now, duration: 0.06, volume: 0.1 * strength, type: "triangle" });
}

// コインの「チャリン」
export function playCoin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 987.77, at: now, duration: 0.06, volume: 0.05, type: "square" });
  playTone(ctx, { frequency: 1318.51, at: now + 0.06, duration: 0.18, volume: 0.05, type: "square" });
}

// 新しいエリアに着いた
export function playArea() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: 0.18, volume: 0.07, type: "triangle" });
  });
  playTone(ctx, { frequency: 1567.98, at: now + 0.36, duration: 0.5, volume: 0.05, type: "triangle" });
}

// ミス。穴に落ちたときは下がっていく音、ぶつかったときは「ドカッ」
export function playMiss(cause: MissCause) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (cause === "pit") {
    [880, 740, 622, 523, 440, 370].forEach((frequency, i) => {
      playTone(ctx, { frequency, at: now + i * 0.07, duration: 0.09, volume: 0.06, type: "triangle" });
    });
    return;
  }
  playNoise(ctx, { at: now, duration: 0.25, volume: 0.3, filter: "lowpass", frequency: 900 });
  playTone(ctx, { frequency: 110, at: now, duration: 0.2, volume: 0.15, type: "square" });
  [392, 311.13, 233.08].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.2 + i * 0.13, duration: 0.18, volume: 0.07, type: "triangle" });
  });
}
