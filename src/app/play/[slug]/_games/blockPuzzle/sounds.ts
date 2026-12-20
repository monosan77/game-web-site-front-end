// ブロックパズルの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// ライン消しの音階（ドレミソラの繰り返し）。コンボが続くほど高い音から鳴らす
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// ピースを持ち上げたときの「ポッ」
export function playPickUp() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 880, at: ctx.currentTime, duration: 0.05, volume: 0.06, type: "triangle" });
}

// 置いたときの「コトッ」
export function playPlace() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.09, volume: 0.22, type: "triangle" });
  playTone(ctx, { frequency: 392, at: now, duration: 0.04, volume: 0.06, type: "square" });
}

// 置けない場所で離したときの低い「ブッ」
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 110, at: ctx.currentTime, duration: 0.08, volume: 0.08, type: "square" });
}

// ライン消し。消したライン数＋1 の音を駆け上がり、コンボが続くほど始まりの音が高くなる
export function playClear(lines: number, combo: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const start = Math.min(combo - 1, SCALE.length - 1);
  for (let i = 0; i <= lines; i++) {
    const frequency = SCALE[Math.min(start + i, SCALE.length - 1)];
    const at = now + i * 0.06;
    playTone(ctx, { frequency, at, duration: 0.18, volume: 0.1, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at, duration: 0.08, volume: 0.03, type: "square" });
  }
  // 光の帯が走る「シャーッ」
  playNoise(ctx, { at: now, duration: 0.25 + lines * 0.05, volume: 0.06, filter: "highpass", frequency: 5000 });
}

// 全消しの「キラキラーン」
export function playAllClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.25;
  [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: 0.5, volume: 0.07, type: "triangle" });
  });
}

// 置ける場所がなくなったときの下がる音
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.15;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.22, volume: 0.1, type: "triangle" });
  });
}
