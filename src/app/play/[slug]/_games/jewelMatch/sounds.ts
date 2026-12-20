// ジュエルマッチの効果音（Web Audio で作る）。消える音は宝石らしいきらめき、ボムはノイズの爆発。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 消えるときの音階（ドレミソラの繰り返し）。連鎖が続くほど高い音になる
const SCALE = [659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 入れ替えた「シュッ」
export function playSwap() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.09, volume: 0.1, filter: "bandpass", frequency: 1600, q: 0.7 });
  playTone(ctx, { frequency: 520, at: now, duration: 0.06, volume: 0.03, type: "triangle" });
}

// そろわずに戻った「ブブッ」
export function playInvalid() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.16;
  playTone(ctx, { frequency: 196, at: now, duration: 0.07, volume: 0.08, type: "square" });
  playTone(ctx, { frequency: 165, at: now + 0.08, duration: 0.09, volume: 0.08, type: "square" });
}

// 宝石が消えた「キラン」。連鎖の数で高くなり、たくさん消えるほど音が厚くなる
export function playClear(chain: number, count: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = SCALE[Math.min(chain - 1, SCALE.length - 1)];
  playTone(ctx, { frequency, at: now, duration: 0.22, volume: 0.09, type: "triangle" });
  playTone(ctx, { frequency: frequency * 2, at: now + 0.02, duration: 0.14, volume: 0.035, type: "sine" });
  if (count >= 4) {
    playTone(ctx, { frequency: frequency * 1.5, at: now + 0.04, duration: 0.2, volume: 0.05, type: "triangle" });
  }
  playNoise(ctx, { at: now, duration: 0.12, volume: 0.05, filter: "highpass", frequency: 6000 });
}

// 特殊な宝石ができた「ピロリン」
export function playSpecialCreated() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.05;
  [1318.51, 1760, 2349.32].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.12, volume: 0.05, type: "sine" });
  });
}

// ラインの効果「ビシュン」（高い音から一気に下がる）
export function playLine() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [2400, 1900, 1500, 1150, 880, 660].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.018, duration: 0.05, volume: 0.035, type: "square" });
  });
  playNoise(ctx, { at: now, duration: 0.18, volume: 0.08, filter: "highpass", frequency: 3000 });
}

// ボムの効果「ドーン」
export function playBomb() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.4, volume: 0.45, filter: "lowpass", frequency: 500 });
  playTone(ctx, { frequency: 82, at: now, duration: 0.35, volume: 0.3, type: "sine" });
  playTone(ctx, { frequency: 55, at: now + 0.03, duration: 0.4, volume: 0.2, type: "sine" });
}

// レインボーの効果「キラキラキラ」（駆け上がる）
export function playRainbow() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  SCALE.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.035, duration: 0.16, volume: 0.045, type: "triangle" });
  });
  playNoise(ctx, { at: now, duration: 0.5, volume: 0.06, filter: "highpass", frequency: 7000 });
}

// フィーバーが始まった
export function playFever() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.1;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.07, duration: 0.14, volume: 0.07, type: "square" });
  });
  [1046.5, 1318.51, 1567.98].forEach((frequency) => {
    playTone(ctx, { frequency, at: now + 0.3, duration: 0.6, volume: 0.05, type: "triangle" });
  });
}

// 残り時間の警告（毎秒）
export function playWarning() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 988, at: ctx.currentTime, duration: 0.06, volume: 0.05, type: "square" });
}

// 時間切れ
export function playTimeUp() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [783.99, 659.25, 523.25, 392].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.14, duration: 0.2, volume: 0.09, type: "triangle" });
  });
}
