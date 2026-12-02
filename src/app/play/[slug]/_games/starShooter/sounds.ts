// スターシューターの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

function context(): AudioContext | null {
  const ctx = getAudioContext();
  return ctx && isSoundEnabled() ? ctx : null;
}

// 高さを from から to へ下げながら鳴らす（爆発の「ボン」など）
function sweep(
  ctx: AudioContext,
  from: number,
  to: number,
  duration: number,
  volume: number,
  type: OscillatorType,
  delay = 0,
) {
  const at = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

// 弾を撃つ音。連射でうるさくならないよう、ごく小さく短くする
export function playShot() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 1500, at: ctx.currentTime, duration: 0.025, volume: 0.018, type: "triangle" });
}

// 弾が敵に当たった（倒していない）
export function playHit() {
  const ctx = context();
  if (!ctx) return;
  playTone(ctx, { frequency: 900, at: ctx.currentTime, duration: 0.02, volume: 0.025, type: "square" });
}

// 敵を倒した「ボン」。大きい敵ほど低く長く
export function playExplosion(big: boolean) {
  const ctx = context();
  if (!ctx) return;
  if (big) {
    sweep(ctx, 260, 40, 0.45, 0.16, "sawtooth");
  } else {
    sweep(ctx, 420, 80, 0.14, 0.08, "square");
  }
}

// パワーアップ・ボーナスを取った
export function playItem() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [659.25, 880, 1318.51].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.05, duration: 0.12, volume: 0.08, type: "triangle" });
  });
}

// やられた
export function playPlayerHit() {
  const ctx = context();
  if (!ctx) return;
  sweep(ctx, 600, 60, 0.6, 0.18, "sawtooth");
}

// ボスが出てくる警告「ウー、ウー」
export function playWarning() {
  const ctx = context();
  if (!ctx) return;
  for (let i = 0; i < 3; i++) {
    sweep(ctx, 880, 440, 0.35, 0.07, "square", i * 0.45);
  }
}

// ボスを倒した: 大きな爆発のあとにファンファーレ
export function playBossDestroyed() {
  const ctx = context();
  if (!ctx) return;
  sweep(ctx, 300, 30, 1.0, 0.2, "sawtooth");
  const now = ctx.currentTime + 0.7;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.1, duration: i === 3 ? 0.6 : 0.16, volume: 0.09, type: "triangle" });
  });
}

// ボスの攻撃が激しくなった「ギュイーン」
export function playBossPhase() {
  const ctx = context();
  if (!ctx) return;
  const at = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(220, at);
  oscillator.frequency.exponentialRampToValueAtTime(880, at + 0.4);
  gain.gain.setValueAtTime(0.08, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.45);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + 0.45);
}

// 母艦のレーザーが出た「ブォン」
export function playLaser() {
  const ctx = context();
  if (!ctx) return;
  sweep(ctx, 140, 70, 0.6, 0.12, "sawtooth");
}

// バリアが攻撃を防いだ「パリン」
export function playBarrierBroken() {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1760, 1318.51, 2093].forEach((frequency, i) => {
    playTone(ctx, { frequency, at: now + i * 0.03, duration: 0.15, volume: 0.06, type: "square" });
  });
}
