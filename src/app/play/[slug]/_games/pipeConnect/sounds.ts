// パイプつなぎの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 管を回した
export function playRotate() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 520, at: ctx.currentTime, duration: 0.04, volume: 0.05, type: "triangle" });
}

// 水が入っている管は回せない
export function playLocked() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 160, at: ctx.currentTime, duration: 0.08, volume: 0.05, type: "square" });
}

// 水が次の管に入った。count は何マス目か（少しずつ音が上がる）。crossed は十字を2回目に通ったとき
export function playFlow(count: number, crossed: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = 330 * 2 ** (Math.min(count, 36) / 24);
  playTone(ctx, { frequency, at: now, duration: 0.07, volume: 0.035, type: "sine" });
  if (crossed) {
    playTone(ctx, { frequency: frequency * 1.5, at: now + 0.05, duration: 0.14, volume: 0.05, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at: now + 0.1, duration: 0.18, volume: 0.04, type: "sine" });
  }
}

// 水が出るまで残りわずか
export function playCountdown() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 880, at: ctx.currentTime, duration: 0.05, volume: 0.05, type: "square" });
}

// 水が出始めた
export function playStart() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 440, at: now, duration: 0.1, volume: 0.06, type: "triangle" });
  playTone(ctx, { frequency: 660, at: now + 0.08, duration: 0.14, volume: 0.06, type: "triangle" });
}

// 出口に届いた
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: i === 3 ? 0.4 : 0.14, volume: 0.07, type: "triangle" });
  });
}

// 水が漏れた
export function playLeak() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 330, 262, 196].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.11, duration: i === 3 ? 0.45 : 0.14, volume: 0.07, type: "triangle" });
  });
}
