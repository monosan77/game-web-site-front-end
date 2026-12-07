// リバーシの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { FLIP_STAGGER_MS } from "@/app/play/[slug]/_games/reversi/constants";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 石を置く「コトッ」と、返る石の「カチカチ」（遠い石ほど遅れて、少しずつ高く）。CPU の手は少し低い音
export function playPlace(distances: number[], byCpu: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = byCpu ? 175 : 220;
  playTone(ctx, { frequency: base, at: now, duration: 0.1, volume: 0.22, type: "triangle" });
  playTone(ctx, { frequency: base * 2, at: now, duration: 0.04, volume: 0.06, type: "square" });
  const sorted = [...distances].sort((a, b) => a - b);
  sorted.forEach((distance, i) => {
    const at = now + 0.06 + (distance * FLIP_STAGGER_MS) / 1000 + i * 0.012;
    playTone(ctx, { frequency: 880 + i * 60, at, duration: 0.035, volume: 0.05, type: "triangle" });
  });
}

// パスの「ポポン」
export function playPass() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 660, at: now, duration: 0.08, volume: 0.08, type: "triangle" });
  playTone(ctx, { frequency: 494, at: now + 0.1, duration: 0.12, volume: 0.08, type: "triangle" });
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
