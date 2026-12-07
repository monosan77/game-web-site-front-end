// まるっとマージの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { MAX_LEVEL } from "@/app/play/[slug]/_games/maruttoMerge/constants";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 落とした「ぽとっ」
export function playDrop() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 520, at: ctx.currentTime, duration: 0.05, volume: 0.05, type: "triangle" });
}

// 合体の「ぽよん」。大きい玉ほど低い音にする
export function playMerge(level: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 1200 * 2 ** (-(level - 2) / 4);
  playTone(ctx, { frequency: base, at: now, duration: 0.08, volume: 0.07, type: "sine" });
  playTone(ctx, { frequency: base * 1.5, at: now + 0.06, duration: 0.12, volume: 0.06, type: "sine" });
  if (level >= MAX_LEVEL - 2) {
    playTone(ctx, { frequency: base * 2, at: now + 0.14, duration: 0.25, volume: 0.06, type: "triangle" });
  }
}

// いちばん大きい玉どうしで消えた
export function playVanish() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: i === 5 ? 0.6 : 0.14, volume: 0.08, type: "triangle" });
  });
}

// 終わり
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.22, volume: 0.1, type: "triangle" });
  });
}
