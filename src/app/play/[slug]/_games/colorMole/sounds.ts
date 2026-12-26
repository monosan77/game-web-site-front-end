// 色ハンマーもぐらたたきの効果音。ピコピコハンマーともぐらの鳴き声。ドタバタ喜劇の音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, voice, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("colorMole", { hit: 2, boom: 1, switch: 1 });

// 失敗をからかうトロンボーンの「ワ」
const trombone = (c: Channel, n: Note, duration = 0.2) => {
  tone(c, { ...n, type: "sawtooth", duration, attack: 0.03, cutoff: 1.5, cutoffTo: 5, q: 3, vibrato: [6, 25] });
};

// 木琴。硬く跳ねる
const xylophone = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.16],
    [3, 0.4, 0.06],
    [6.1, 0.15, 0.03],
  ]);

// 叩けた「ピコッ」と、もぐらの「キュッ」。コンボの倍率が高いほど少し高い音
export function playHit(rate: number) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  const up = 1 + (rate - 1) * 0.2;
  sample(channel, "hit", { volume: 0.3, rate: 1.3 });
  tone(channel, { type: "square", frequency: 880 * up, to: 1250 * up, duration: 0.035, volume: 0.06, cutoff: 4 });
  tone(channel, {
    type: "square",
    frequency: 1250 * up,
    to: 700 * up,
    delay: 0.05,
    duration: 0.05,
    volume: 0.05,
    cutoff: 4,
  });
  voice(channel, { frequency: 420 * up, to: 680 * up, delay: 0.05, duration: 0.09, volume: 0.2, from: "u", into: "i" });
}

// 虹もぐら。はしゃぐ声と、木琴の駆け上がり
export function playRainbow() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  voice(channel, { frequency: 400, to: 900, duration: 0.3, volume: 0.22, from: "u", into: "a" });
  run(channel, xylophone, notes("C5 E5 G5 B5 C6 E6 G6"), { step: 0.035, volume: 0.17 });
}

// 違う色で叩いた。もぐらの「ンベッ」
export function playWrong() {
  const channel = openChannel({ space: "room", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "hit", { volume: 0.2, rate: 0.8 });
  voice(channel, { frequency: 190, to: 130, duration: 0.28, volume: 0.36, from: "e", into: "o" });
}

// 爆弾の「ボカン！」。漫画のように軽く、最後に跳ねる
export function playBoom() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "boom", { volume: 0.6 });
  glide(channel, { from: 320, to: 45, duration: 0.3, volume: 0.4 });
  sweep(channel, { filter: "lowpass", from: 5000, to: 300, duration: 0.35, volume: 0.3 });
  tone(channel, { type: "sine", frequency: 160, delay: 0.3, duration: 0.4, volume: 0.18, vibrato: [14, 260] });
}

// 逃がした。もぐらの「ウヒヒ」
export function playEscape() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  for (let i = 0; i < 3; i++) {
    voice(channel, {
      frequency: 420 - i * 40,
      to: 350 - i * 40,
      delay: i * 0.075,
      duration: 0.05,
      volume: 0.15,
      from: "u",
      into: "i",
    });
  }
}

// ハンマーの色を変えた「カチッ」
export function playSwitch(color: number) {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "switch", { volume: 0.16, rate: [0.9, 1.1, 1.35][color] });
}

// ゲーム終了。トロンボーンの「ワ、ワ、ワ、ワーン」
export function playOver() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, trombone, notes("D4 Db4 C4"), { step: 0.27, volume: 0.17 });
  trombone(channel, { frequency: 246.94, delay: 0.81, volume: 0.18 }, 0.7);
}
