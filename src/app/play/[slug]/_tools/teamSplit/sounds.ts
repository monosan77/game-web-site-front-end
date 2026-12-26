// チーム分けの効果音。体育館。ティンパニと、審判のホイッスル。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("teamSplit", { deal: 1 });

// ティンパニ
const timpani = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 0.8],
    [1.5, 0.5, 0.5],
    [1.99, 0.3, 0.35],
    [2.44, 0.2, 0.2],
  ]);
  glide(c, { from: n.frequency * 1.4, to: n.frequency, duration: 0.08, delay: n.delay, volume: n.volume * 0.5 });
};

// 審判のホイッスル。中の玉が震える
const whistle = (channel: Channel, delay: number, duration: number) => {
  tone(channel, {
    type: "triangle",
    frequency: 2350,
    delay,
    duration,
    volume: 0.075,
    attack: 0.01,
    release: 0.04,
    cutoff: 3,
    vibrato: [34, 110],
  });
  sweep(channel, { filter: "bandpass", from: 2500, to: 2500, duration: duration * 1.5, volume: 0.05, q: 3, delay });
};

// 1人配るごとの「パッ」。配るほど少しずつ高くする
export function playDeal(index: number) {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "deal", { volume: 0.3, rate: 1.3 + Math.min(index, 30) * 0.015 });
}

// くじを開いたときの「ドドン！」（チームごとに高さを変える）
export function playReveal(team: number) {
  const channel = openChannel({ space: "hall", reverb: 0.35 });
  if (!channel) return;
  const base = 98 * 2 ** ((team % 5) / 6);
  run(channel, timpani, [base * 0.75, base * 0.75, base], { step: 0.09, volume: 0.38 });
  for (const ratio of [4, 5, 6]) {
    tone(channel, {
      type: "sawtooth",
      frequency: base * ratio,
      delay: 0.18,
      duration: 0.25,
      volume: 0.045,
      cutoff: 4,
      cutoffTo: 1.5,
      detune: [-8, 8],
    });
  }
}

// 配り終わったときの「ピッ、ピーッ」
export function playDone() {
  const channel = openChannel({ space: "hall", reverb: 0.35 });
  if (!channel) return;
  whistle(channel, 0.05, 0.1);
  whistle(channel, 0.23, 0.4);
}
