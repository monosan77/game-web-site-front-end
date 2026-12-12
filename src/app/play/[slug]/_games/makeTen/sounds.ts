// 10をつくるの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 囲んだ合計が変わった（ちょうど10なら少し高い音）
export function playSum(exact: boolean) {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, {
    frequency: exact ? 1318.5 : 880,
    at: ctx.currentTime,
    duration: 0.03,
    volume: exact ? 0.05 : 0.025,
    type: "triangle",
  });
}

// 消した（一度に消した数が多いほど和音を重ねる）
export function playClear(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [783.99, 987.77, 1174.66, 1567.98].slice(0, Math.min(4, Math.max(2, count)));
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.045, duration: 0.12, volume: 0.06, type: "triangle" });
  });
}

// 10 にならずに離した
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 196, at: ctx.currentTime, duration: 0.1, volume: 0.05, type: "square" });
}

// 残り時間が少ない（1秒ごと）
export function playTick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1046.5, at: ctx.currentTime, duration: 0.05, volume: 0.04, type: "square" });
}

// 終わり（全部消したときは明るく）
export function playEnd(allCleared: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = allCleared ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [783.99, 659.25, 523.25];
  notes.forEach((frequency, i) => {
    playTone(ctx, {
      frequency,
      at: now + i * 0.1,
      duration: i === notes.length - 1 ? 0.4 : 0.14,
      volume: 0.08,
      type: "triangle",
    });
  });
}
