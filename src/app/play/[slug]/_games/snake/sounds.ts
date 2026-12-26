// スネークの効果音。砂漠のヘビ使い。鼻にかかった笛と、かみ砕く音、「シューッ」という息。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("snake", { bite: 2, crash: 1 });

// ヘビ使いの笛（プーンギー）。低い持続音の上で、鼻にかかった旋律が鳴る
const pungi = (c: Channel, n: Note, duration = 0.09) => {
  tone(c, { ...n, type: "square", duration, attack: 0.015, release: 0.05, cutoff: 5, q: 5, vibrato: [8, 28] });
};
const drone = (channel: Channel, delay: number, duration: number) => {
  tone(channel, {
    type: "sawtooth",
    frequency: 146.83,
    delay,
    duration,
    volume: 0.055,
    cutoff: 6,
    q: 3,
    detune: [-5, 5],
    attack: 0.05,
  });
};

// エサを食べたときの音階（中東風）。ステージの中で食べるほど高くなる
const SCALE = notes("D4 Eb4 F#4 G4 A4 Bb4 C5 D5 Eb5 F#5");

// 曲がったときの「シュッ」
export function playTurn() {
  const channel = openChannel({ space: "outdoor", reverb: 0.04 });
  if (!channel) return;
  sweep(channel, { filter: "highpass", from: 4500, to: 6500, duration: 0.07, volume: 0.055, attack: 0.025 });
}

// エサを食べた「シャクッ」。countInStage はステージの中で何個目か（0始まり）
export function playEat(countInStage: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "bite", { volume: 0.42, rate: 1.5 });
  pungi(channel, { frequency: SCALE[Math.min(countInStage, SCALE.length - 1)], delay: 0.05, volume: 0.085 });
}

// 次のステージに進んだ。笛の旋律と、障害物の予告の太鼓
export function playStageUp() {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  drone(channel, 0.1, 0.65);
  run(channel, pungi, notes("D5 Eb5 D5 C5 Bb4 A4 D5"), { step: 0.085, volume: 0.075, delay: 0.1 });
  for (const delay of [0.8, 0.98]) {
    glide(channel, { from: 340, to: 210, duration: 0.09, delay, volume: 0.3 });
    strike(channel, { frequency: 620, delay, volume: 0.13 }, [
      [1, 1, 0.06],
      [1.6, 0.6, 0.04],
    ]);
  }
}

// ぶつかった「ドンッ」と、「シューッ」。笛がしぼむ
export function playCrash() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "crash", { volume: 0.6 });
  sweep(channel, { filter: "highpass", from: 7000, to: 3000, duration: 0.6, volume: 0.14, attack: 0.05, delay: 0.08 });
  drone(channel, 0.4, 0.8);
  tone(channel, {
    type: "square",
    frequency: 440,
    to: 146.83,
    delay: 0.4,
    duration: 0.85,
    volume: 0.085,
    cutoff: 5,
    q: 5,
    vibrato: [8, 45],
  });
}
