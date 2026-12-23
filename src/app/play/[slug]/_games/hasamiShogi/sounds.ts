// はさみ将棋の効果音（Web Audio で木の駒の音を作る）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 駒を置いた「パチッ」（高い音と、短い木の響き）
export function playPlace() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 2600, at: now, duration: 0.012, volume: 0.09, type: "square" });
  playTone(ctx, { frequency: 820, at: now + 0.004, duration: 0.05, volume: 0.1, type: "triangle" });
  playTone(ctx, { frequency: 410, at: now + 0.008, duration: 0.07, volume: 0.06, type: "sine" });
}

// 駒を持ち上げた「コッ」
export function playPick() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1300, at: ctx.currentTime, duration: 0.025, volume: 0.05, type: "triangle" });
}

// 取った（取られた）
export function playCapture(mine: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = mine ? [784, 1047, 1319] : [523, 392, 330];
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + 0.06 + i * 0.07, duration: 0.14, volume: 0.07, type: "triangle" });
  });
}

// 勝ち
export function playWin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523, 659, 784, 1047, 784, 1047].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.1, duration: i === 5 ? 0.5 : 0.14, volume: 0.08, type: "triangle" });
  });
}

// 負け
export function playLose() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 392, 349, 294].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.2, duration: 0.3, volume: 0.08, type: "sine" });
  });
}
