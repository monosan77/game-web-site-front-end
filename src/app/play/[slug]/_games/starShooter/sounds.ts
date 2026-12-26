// スターシューターの効果音。宇宙戦。レーザー、シールド、真空に響く爆発、警報。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { fm, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("starShooter", { blast: 2, shield: 1 });

// 宇宙船のシンセサイザー。ゆっくり明るくなる和音
const starship = (c: Channel, n: Note, duration = 0.5) => {
  tone(c, { ...n, type: "square", duration, attack: 0.06, release: 0.4, cutoff: 1.5, cutoffTo: 6, detune: [-11, 11] });
};

// 弾を撃つ音。連射でうるさくならないよう、ごく小さく短くする
export function playShot() {
  const channel = openChannel({ space: "vast", reverb: 0.03 });
  if (!channel) return;
  tone(channel, {
    type: "sawtooth",
    frequency: 1700,
    to: 420,
    duration: 0.05,
    attack: 0.002,
    release: 0.02,
    volume: 0.022,
    cutoff: 3,
  });
}

// 弾が敵に当たった（倒していない）
export function playHit() {
  const channel = openChannel({ space: "vast", reverb: 0.04 });
  if (!channel) return;
  fm(channel, { frequency: 310, ratio: 2.63, index: 3, decay: 0.05, volume: 0.045 });
}

// 敵を倒した。大きい敵ほど低く長く
export function playExplosion(big: boolean) {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  if (big) {
    sample(channel, "blast", { volume: 0.6, rate: 0.55 });
    fm(channel, { frequency: 68, ratio: 1.41, index: 9, decay: 0.7, volume: 0.3 });
    sweep(channel, { filter: "lowpass", from: 4200, to: 160, duration: 0.8, volume: 0.3, q: 3 });
  } else {
    sample(channel, "blast", { volume: 0.17, rate: 1.4 });
    fm(channel, { frequency: 190, ratio: 1.41, index: 5, decay: 0.16, volume: 0.11 });
  }
}

// パワーアップ・ボーナスを取った。エネルギーが充填される
export function playItem() {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  tone(channel, {
    type: "sawtooth",
    frequency: 220,
    to: 880,
    duration: 0.24,
    volume: 0.07,
    cutoff: 2,
    cutoffTo: 7,
    q: 6,
  });
  run(channel, (c, n) => fm(c, { ...n, ratio: 1.5, index: 1.4, decay: 0.3 }), notes("A5 E6"), {
    step: 0.07,
    volume: 0.11,
    delay: 0.2,
  });
}

// やられた。機体が壊れ、通信が途切れる
export function playPlayerHit() {
  const channel = openChannel({ space: "vast", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "blast", { volume: 0.7, rate: 0.7 });
  fm(channel, { frequency: 90, ratio: 2.7, index: 8, decay: 0.9, volume: 0.3 });
  tone(channel, {
    type: "sawtooth",
    frequency: 760,
    to: 50,
    duration: 0.8,
    volume: 0.11,
    cutoff: 6,
    q: 4,
    vibrato: [24, 200],
  });
}

// ボスが出てくる警報「ウーーッ、ウーーッ」
export function playWarning() {
  const channel = openChannel({ space: "vast", reverb: 0.25 });
  if (!channel) return;
  for (let i = 0; i < 3; i++) {
    tone(channel, {
      type: "sawtooth",
      frequency: 330,
      to: 620,
      delay: i * 0.45,
      duration: 0.32,
      volume: 0.1,
      cutoff: 4,
      q: 3,
      detune: [-8, 8],
    });
  }
}

// ボスを倒した。連なる爆発のあと、宇宙が開けるような和音
export function playBossDestroyed() {
  const channel = openChannel({ space: "vast", reverb: 0.4 });
  if (!channel) return;
  [0, 0.18, 0.32, 0.55].forEach((delay, i) =>
    sample(channel, "blast", { delay, volume: 0.6 - i * 0.06, rate: 0.75 - i * 0.1 }),
  );
  fm(channel, { frequency: 52, ratio: 1.41, index: 10, decay: 1.4, volume: 0.35 });
  sweep(channel, { filter: "lowpass", from: 5000, to: 120, duration: 1.2, volume: 0.25 });
  for (const f of notes("F3 C4 G4 A4 E5")) starship(channel, { frequency: f, delay: 0.8, volume: 0.05 }, 0.5);
  for (const f of notes("G3 D4 B4 D5 G5")) starship(channel, { frequency: f, delay: 1.35, volume: 0.05 }, 0.8);
}

// ボスの攻撃が激しくなった。動力が上がる
export function playBossPhase() {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  tone(channel, {
    type: "sawtooth",
    frequency: 70,
    to: 420,
    duration: 0.55,
    volume: 0.14,
    cutoff: 3,
    cutoffTo: 9,
    q: 7,
    detune: [-15, 15],
  });
}

// 母艦のレーザーが出た「ヴォォン」
export function playLaser() {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  tone(channel, {
    type: "sawtooth",
    frequency: 98,
    to: 82,
    duration: 0.6,
    volume: 0.17,
    cutoff: 14,
    cutoffTo: 4,
    q: 4,
    detune: [-20, 0, 20],
    vibrato: [32, 60],
  });
}

// バリアが攻撃を防いだ
export function playBarrierBroken() {
  const channel = openChannel({ space: "vast", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "shield", { volume: 0.35, rate: 0.8 });
  fm(channel, { frequency: 880, ratio: 3.17, index: 4, decay: 0.45, volume: 0.13 });
}
