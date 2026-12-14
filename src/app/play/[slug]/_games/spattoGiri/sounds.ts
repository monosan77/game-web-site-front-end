// スパッと斬りの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 切った「シュッ」。続けて切るほど少しずつ高い音
export function playCut(combo: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 520 * 2 ** (Math.min(combo - 1, 8) / 12);
  playTone(ctx, { frequency: base * 2, at: now, duration: 0.04, volume: 0.06, type: "sawtooth" });
  playTone(ctx, { frequency: base, at: now + 0.02, duration: 0.09, volume: 0.12, type: "triangle" });
}

// 連斬りのボーナス「ピロリン」
export function playCombo(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [659.25, 783.99, 1046.5, 1318.51].slice(0, Math.min(count - 1, 4));
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.12, volume: 0.1, type: "square" });
  });
}

// 落とした「ポトッ」
export function playDrop() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 220, at: now, duration: 0.12, volume: 0.16, type: "triangle" });
  playTone(ctx, { frequency: 165, at: now + 0.1, duration: 0.18, volume: 0.14, type: "triangle" });
}

// 爆弾の「ドーン」
export function playBomb() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [110, 82.41, 61.74, 46.25].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.3, volume: 0.22, type: "sawtooth" });
  });
}

// 終わり
export function playOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.3 + i * 0.14, duration: 0.2, volume: 0.1, type: "triangle" });
  });
}
