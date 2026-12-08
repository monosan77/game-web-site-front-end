// バブルシューターの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 撃った「ぽしゅっ」
export function playShoot() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 660, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "triangle" });
}

// 壁で跳ね返った
export function playBounce() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 330, at: ctx.currentTime, duration: 0.04, volume: 0.04, type: "square" });
}

// くっついた（消えなかった）
export function playStick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 220, at: ctx.currentTime, duration: 0.06, volume: 0.06, type: "triangle" });
}

// 消えた。数が多いほど高い音を重ねる
export function playPop(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = Math.min(count, 6);
  for (let i = 0; i < notes; i++) {
    playTone(ctx, { frequency: 700 * 2 ** (i / 6), at: now + i * 0.035, duration: 0.07, volume: 0.05, type: "sine" });
  }
}

// まとめて落ちた。落ちた数が多いほど長く鳴らす
export function playDrop(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = Math.min(3 + Math.floor(count / 3), 10);
  for (let i = 0; i < notes; i++) {
    playTone(ctx, {
      frequency: 1046.5 * 2 ** (-i / 12),
      at: now + 0.08 + i * 0.05,
      duration: 0.09,
      volume: 0.05,
      type: "triangle",
    });
  }
}

// 天井が下がった「ずしん」
export function playCeiling() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 110, at: now, duration: 0.25, volume: 0.12, type: "square" });
  playTone(ctx, { frequency: 82.41, at: now + 0.05, duration: 0.3, volume: 0.1, type: "triangle" });
}

// クリア
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: i === 3 ? 0.4 : 0.12, volume: 0.08, type: "triangle" });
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
