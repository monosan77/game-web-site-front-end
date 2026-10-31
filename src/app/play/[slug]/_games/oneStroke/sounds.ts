// ひとふで書きの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 線を伸ばす音の高さ（ソから2オクターブ上のソまで）。埋まった割合に合わせて上がる
const LOW = 392;
const OCTAVES = 2;

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 線を1マス伸ばした。progress は埋まった割合（0〜1）
export function playStep(progress: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = LOW * 2 ** (OCTAVES * progress);
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.07, volume: 0.07, type: "triangle" });
}

// 線を1マス戻した
export function playBack() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 220, at: ctx.currentTime, duration: 0.04, volume: 0.05, type: "triangle" });
}

// クリアの「タラララーン」
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [783.99, 987.77, 1174.66, 1567.98].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: i === 3 ? 0.5 : 0.15, volume: 0.09, type: "triangle" });
  });
}

// 残り時間が少ないときの毎秒の「ピッ」
export function playWarning() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1320, at: ctx.currentTime, duration: 0.06, volume: 0.06, type: "square" });
}

// 時間切れ
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.22, volume: 0.1, type: "triangle" });
  });
}
