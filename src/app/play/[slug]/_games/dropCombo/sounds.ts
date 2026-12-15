// ドロップコンボの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { comboTier } from "@/app/play/[slug]/_games/dropCombo/logic";

// コンボの音の高さ（ドの音から、1コンボごとに音階を上がる）
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98];

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// ドロップをつかんだ
export function playPick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 660, at: ctx.currentTime, duration: 0.06, volume: 0.06, type: "triangle" });
}

// ドロップが入れ替わった
export function playSwap() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 420, at: ctx.currentTime, duration: 0.035, volume: 0.035, type: "triangle" });
}

// かたまりが1つ消えた。combo は何コンボ目か。形のボーナスがあれば和音を重ねる
export function playCombo(combo: number, shaped: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const frequency = SCALE[Math.min(SCALE.length - 1, combo - 1)];
  playTone(ctx, { frequency, at: now, duration: 0.14, volume: 0.07, type: "triangle" });
  if (shaped) {
    playTone(ctx, { frequency: frequency * 1.5, at: now + 0.04, duration: 0.18, volume: 0.05, type: "triangle" });
    playTone(ctx, { frequency: frequency * 2, at: now + 0.08, duration: 0.22, volume: 0.04, type: "sine" });
  }
  // コンボが増えてきたら、低いドンという音と、高いきらきらした音を重ねて盛り上げる
  const tier = comboTier(combo);
  if (tier >= 2) {
    playTone(ctx, { frequency: 110, at: now, duration: 0.22, volume: 0.05 + tier * 0.02, type: "sine" });
    playTone(ctx, { frequency: frequency * 4, at: now + 0.05, duration: 0.12, volume: 0.015 * tier, type: "sine" });
  }
}

// 操作の時間が残りわずか
export function playTick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1200, at: ctx.currentTime, duration: 0.03, volume: 0.04, type: "square" });
}

// 時間切れ
export function playEnd() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.12, duration: i === 3 ? 0.5 : 0.16, volume: 0.08, type: "triangle" });
  });
}
