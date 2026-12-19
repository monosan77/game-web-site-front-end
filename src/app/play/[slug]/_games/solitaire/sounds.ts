// ソリティアの効果音（Web Audio で作る）。カードを扱う音はノイズで紙らしく、組札・クリアは音階で鳴らす。効果音のオン・オフ設定に従う
import { getAudioContext, playNoise, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 組札の音階（A から K まで駆け上がる）
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98, 1760];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// カードを置いた「パチッ」（紙がはじける音と、台に当たる低い音）
function snap(ctx: AudioContext, at: number, volume = 1) {
  playNoise(ctx, { at, duration: 0.035, volume: 0.32 * volume, filter: "bandpass", frequency: 2200, q: 0.8 });
  playTone(ctx, { frequency: 170, at, duration: 0.05, volume: 0.09 * volume, type: "triangle" });
}

// 山札をめくる「シュッ」
export function playDraw() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.07, volume: 0.14, filter: "highpass", frequency: 3200 });
  snap(ctx, now + 0.05, 0.5);
}

// めくった札を山札に戻す「ザザッ」（カードの束をそろえる音）
export function playRecycle() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 5; i++) {
    playNoise(ctx, { at: now + i * 0.028, duration: 0.04, volume: 0.1, filter: "highpass", frequency: 2400 });
  }
  snap(ctx, now + 0.16, 0.8);
}

// 場札に置いた「パチッ」
export function playPlace() {
  const ctx = context();
  if (!ctx) return;
  snap(ctx, ctx.currentTime);
}

// 組札に置いた。数字が大きいほど高い音
export function playFoundation(rank: number) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = SCALE[Math.min(rank, SCALE.length) - 1];
  snap(ctx, now, 0.7);
  playTone(ctx, { frequency, at: now + 0.02, duration: 0.18, volume: 0.08, type: "triangle" });
  playTone(ctx, { frequency: frequency * 2, at: now + 0.02, duration: 0.08, volume: 0.02, type: "sine" });
}

// 裏のカードが表になった「ペラッ」
export function playFlip() {
  const ctx = context();
  if (!ctx) return;
  const at = ctx.currentTime + 0.06;
  playNoise(ctx, { at, duration: 0.05, volume: 0.12, filter: "bandpass", frequency: 4200, q: 1.2 });
  playTone(ctx, { frequency: 880, at, duration: 0.05, volume: 0.03, type: "triangle" });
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
  const now = ctx.currentTime;
  playNoise(ctx, { at: now, duration: 0.06, volume: 0.1, filter: "highpass", frequency: 2600 });
  playTone(ctx, { frequency: 440, at: now + 0.03, duration: 0.06, volume: 0.04, type: "triangle" });
}

// 配りをクリアした
export function playClear() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.08, duration: 0.4, volume: 0.08, type: "triangle" });
  });
  // 最後に和音を重ね、キラキラを散らす
  const chordAt = now + 0.45;
  [1046.5, 1318.51, 1567.98].forEach((frequency) => {
    playTone(ctx, { frequency, at: chordAt, duration: 0.9, volume: 0.05, type: "triangle" });
  });
  [2093, 2637, 3136, 2349, 2794].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: chordAt + 0.08 + i * 0.07, duration: 0.12, volume: 0.025, type: "sine" });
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
