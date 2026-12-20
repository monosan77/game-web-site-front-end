// ブロックドロップの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// ライン消しの音階（ドレミソラの繰り返し）。コンボが続くほど高い音から鳴らす
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 左右に動いた「カッ」。押し続けて連続で動くときも鳴るので、小さく短くする
export function playMove() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 820, at: ctx.currentTime, duration: 0.025, volume: 0.025, type: "triangle" });
}

// 回した「キュッ」
export function playRotate() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 1046.5, at: now, duration: 0.035, volume: 0.035, type: "triangle" });
  playTone(ctx, { frequency: 1568, at: now + 0.02, duration: 0.03, volume: 0.02, type: "triangle" });
}

// ホールドの「ポポッ」
export function playHold() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 659.25, at: now, duration: 0.05, volume: 0.05, type: "triangle" });
  playTone(ctx, { frequency: 987.77, at: now + 0.05, duration: 0.06, volume: 0.05, type: "triangle" });
}

// 着地して固定された「コトッ」
export function playLock() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 196, at: now, duration: 0.08, volume: 0.16, type: "triangle" });
  playTone(ctx, { frequency: 392, at: now, duration: 0.03, volume: 0.04, type: "square" });
}

// 一気に落とした「ドンッ」
export function playHardDrop() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 130.81, at: now, duration: 0.14, volume: 0.28, type: "triangle" });
  playTone(ctx, { frequency: 65.41, at: now, duration: 0.18, volume: 0.22, type: "sine" });
  playTone(ctx, { frequency: 1800, at: now, duration: 0.02, volume: 0.03, type: "square" });
}

// ライン消し。消したライン数＋1 の音を駆け上がり、コンボが続くほど始まりの音が高くなる。4ライン消しは和音を重ねる
export function playClear(lines: number, combo: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.03;
  const start = Math.min(Math.max(combo, 0), SCALE.length - 1);
  for (let i = 0; i <= lines; i++) {
    const frequency = SCALE[Math.min(start + i, SCALE.length - 1)];
    const at = now + i * 0.055;
    playTone(ctx, { frequency, at, duration: 0.18, volume: 0.1, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at, duration: 0.07, volume: 0.03, type: "square" });
  }
  if (lines === 4) {
    const at = now + 5 * 0.055;
    [1046.5, 1318.51, 1567.98, 2093].forEach((frequency) => {
      playTone(ctx, { frequency, at, duration: 0.5, volume: 0.05, type: "triangle" });
    });
  }
}

// レベルが上がった「ピロリロリン」
export function playLevelUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.35;
  [783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.06, duration: 0.14, volume: 0.06, type: "square" });
  });
}

// ゲームオーバーの下がる音
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.1;
  [392, 329.63, 261.63, 196].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.17, duration: 0.24, volume: 0.1, type: "triangle" });
  });
}
