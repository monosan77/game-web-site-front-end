// ソリティアの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 組札の音階（A から K まで駆け上がる）
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98, 1760];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 山札をめくる「シュッ」
export function playDraw() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1400, at: ctx.currentTime, duration: 0.03, volume: 0.03, type: "triangle" });
}

// めくった札を山札に戻す
export function playRecycle() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [700, 500, 350].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.04, duration: 0.05, volume: 0.04, type: "triangle" });
  });
}

// 場札に置いた「パチッ」
export function playPlace() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 330, at: now, duration: 0.06, volume: 0.14, type: "triangle" });
  playTone(ctx, { frequency: 1200, at: now, duration: 0.02, volume: 0.03, type: "square" });
}

// 組札に置いた。数字が大きいほど高い音
export function playFoundation(rank: number) {
  const ctx = context();
  if (!ctx) return;
  const frequency = SCALE[Math.min(rank, SCALE.length) - 1];
  playTone(ctx, { frequency, at: ctx.currentTime, duration: 0.16, volume: 0.09, type: "triangle" });
}

// 裏のカードが表になった
export function playFlip() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 880, at: ctx.currentTime + 0.05, duration: 0.05, volume: 0.05, type: "triangle" });
}

// 置けない場所で離した・動かす先がない
export function playMiss() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 110, at: ctx.currentTime, duration: 0.08, volume: 0.08, type: "square" });
}

// 1手戻す
export function playUndo() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 440, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "triangle" });
}

// 配りをクリアした
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.4, volume: 0.08, type: "triangle" });
  });
}

// 残り時間の警告（毎秒）
export function playWarning() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 988, at: ctx.currentTime, duration: 0.07, volume: 0.06, type: "square" });
}

// 時間切れ・終了
export function playGameOver() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.22, volume: 0.1, type: "triangle" });
  });
}
