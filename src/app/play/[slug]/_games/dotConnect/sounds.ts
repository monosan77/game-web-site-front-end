// ドットつなぎの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// つなぐ音の高さ（ドの音から、1個つなぐごとに全音ずつ上がる）
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 線を伸ばした。length はつないだ個数
export function playLink(length: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = SCALE[Math.min(SCALE.length - 1, Math.max(0, length - 1))];
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.08, volume: 0.07, type: "triangle" });
}

// 線を縮めた・輪をほどいた
export function playUnlink() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 330, at: ctx.currentTime, duration: 0.05, volume: 0.05, type: "triangle" });
}

// 輪にして閉じた
export function playLoop() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1046.5, 1318.51, 1567.98].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.04, duration: 0.18, volume: 0.06, type: "triangle" });
  });
}

// 消えた（多いほど和音を重ねる）
export function playClear(count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53].slice(0, Math.min(5, Math.max(2, Math.ceil(count / 2))));
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.045, duration: 0.12, volume: 0.06, type: "triangle" });
  });
}

// つなげる組がなくなって並べ替えた
export function playShuffle() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [659.25, 523.25, 659.25, 783.99].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.07, volume: 0.05, type: "square" });
  });
}

// 手数を使い切った
export function playEnd() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.12, duration: i === 3 ? 0.5 : 0.16, volume: 0.08, type: "triangle" });
  });
}
