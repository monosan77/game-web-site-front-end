// エアホッケーの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { PUCK_MAX_SPEED } from "@/app/play/[slug]/_games/airHockey/constants";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// マレットで打った「カコッ」。強く打つほど高く大きい
export function playHit(speed: number) {
  const ctx = context();
  if (!ctx) return;
  const power = Math.min(1, speed / PUCK_MAX_SPEED);
  const now = ctx.currentTime;
  playTone(ctx, {
    frequency: 300 + power * 500,
    at: now,
    duration: 0.06,
    volume: 0.08 + power * 0.14,
    type: "triangle",
  });
  playTone(ctx, {
    frequency: 1200 + power * 800,
    at: now,
    duration: 0.02,
    volume: 0.03 + power * 0.05,
    type: "square",
  });
}

// 壁に当たった「コッ」
export function playWall(speed: number) {
  const ctx = context();
  if (!ctx) return;
  const power = Math.min(1, speed / PUCK_MAX_SPEED);
  playTone(ctx, { frequency: 180, at: ctx.currentTime, duration: 0.05, volume: 0.04 + power * 0.08, type: "triangle" });
}

// ゴール。決めたら上がる音、決められたら下がる音
export function playGoal(byPlayer: boolean) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = byPlayer ? [659.25, 783.99, 1046.5] : [392, 311.13, 246.94];
  notes.forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.09, duration: 0.18, volume: 0.1, type: "triangle" });
  });
}

// 勝ったときのファンファーレ
export function playWin() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.3;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.1, duration: i === 3 ? 0.5 : 0.16, volume: 0.1, type: "triangle" });
  });
}

// 負けたときの下がる音
export function playLose() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + 0.3;
  [392, 329.63, 261.63].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.16, duration: 0.24, volume: 0.1, type: "triangle" });
  });
}
