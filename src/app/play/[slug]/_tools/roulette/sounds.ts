// ルーレットの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 項目の境目を通ったときの「カチッ」
export function playTick() {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return;
  playTone(ctx, { frequency: 1400, at: ctx.currentTime, duration: 0.035, volume: 0.12, type: "triangle" });
}

// ラッパのような音を1つ鳴らす。のこぎり波を2本わずかにずらして重ね、高音を削って柔らかくする
function brass(ctx: AudioContext, frequency: number, at: number, duration: number, volume: number) {
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2200;
  const gain = ctx.createGain();
  // 立ち上がりを少しだけ遅らせ、伸ばしたあとに消す
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.025);
  gain.gain.setValueAtTime(volume, at + duration * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  filter.connect(gain).connect(ctx.destination);
  for (const detune of [-6, 6]) {
    const oscillator = ctx.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    oscillator.connect(filter);
    oscillator.start(at);
    oscillator.stop(at + duration);
  }
}

// 当たったときのファンファーレ「パッパカパーン！」（ソ・ソ・ソ → ド・ミ・ソの和音）
export function playFanfare() {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return;
  const now = ctx.currentTime;
  const G4 = 392;
  brass(ctx, G4, now, 0.13, 0.09);
  brass(ctx, G4, now + 0.16, 0.07, 0.09);
  brass(ctx, G4, now + 0.24, 0.07, 0.09);
  // 最後は和音で長く伸ばす
  for (const frequency of [523.25, 659.25, 783.99]) {
    brass(ctx, frequency, now + 0.33, 0.9, 0.06);
  }
}
