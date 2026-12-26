// バブルシューターの効果音。せっけんの泡とグラスハープ。はじける音はすべて泡から作る。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pop, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("bubbleShooter", { ceiling: 1, wet: 1 });

// ぬれた指でグラスのふちをなでたような、ゆっくり立ち上がる音
const glassHarp = (c: Channel, n: Note) => {
  tone(c, { ...n, type: "sine", duration: 0.28, attack: 0.09, release: 0.5, vibrato: [5, 7] });
  tone(c, {
    ...n,
    frequency: n.frequency * 2.01,
    volume: n.volume * 0.25,
    type: "sine",
    duration: 0.2,
    attack: 0.12,
    release: 0.4,
  });
};

// 泡が1つはじけた「プチッ」
const burst = (c: Channel, n: Note) => {
  pop(c, n);
  sweep(c, {
    filter: "highpass",
    from: 5000,
    to: 8000,
    duration: 0.025,
    volume: n.volume * 0.5,
    delay: (n.delay ?? 0) + 0.03,
  });
};

// 撃った「ぷしゅっ」
export function playShoot() {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 700, to: 2600, duration: 0.14, volume: 0.22, attack: 0.02 });
  pop(channel, { frequency: 380, volume: 0.16 });
}

// 壁で跳ね返った「ポン」
export function playBounce() {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  pop(channel, { frequency: 260, volume: 0.15 });
}

// くっついた（消えなかった）「ぺとっ」
export function playStick() {
  const channel = openChannel({ space: "hall", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "wet", { volume: 0.22, rate: 1.5 });
}

// 消えた。数が多いほど、泡がばらばらとたくさんはじける
export function playPop(count: number) {
  const channel = openChannel({ space: "hall", reverb: 0.3 });
  if (!channel) return;
  const total = Math.min(3 + count, 14);
  for (let i = 0; i < total; i++) {
    burst(channel, {
      frequency: 500 + Math.random() * 700 + i * 30,
      delay: i * 0.032 + Math.random() * 0.015,
      volume: 0.15,
    });
  }
}

// まとめて落ちた。落ちた数が多いほど長く、下の水に沈んでいく
export function playDrop(count: number) {
  const channel = openChannel({ space: "hall", reverb: 0.35 });
  if (!channel) return;
  const total = Math.min(4 + Math.floor(count / 2), 12);
  for (let i = 0; i < total; i++) pop(channel, { frequency: 900 * 0.87 ** i, delay: 0.08 + i * 0.055, volume: 0.17 });
}

// 天井が下がった「ずしん」
export function playCeiling() {
  const channel = openChannel({ space: "hall", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "ceiling", { volume: 0.4, rate: 0.6 });
  glide(channel, { from: 110, to: 48, duration: 0.3, volume: 0.35 });
}

// クリア。グラスハープの和音が、下から順に満ちる
export function playClear() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  run(channel, glassHarp, notes("D4 A4 D5 F#5 A5 E6"), { step: 0.13, volume: 0.1 });
  for (let i = 0; i < 10; i++) pop(channel, { frequency: 600 + i * 90, delay: 0.5 + i * 0.05, volume: 0.06 });
}

// 終わり。グラスハープの高さがゆっくり落ちる
export function playGameOver() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  for (const [i, f] of notes("A4 F4 D4").entries()) {
    tone(channel, {
      type: "sine",
      frequency: f,
      to: f * 0.89,
      delay: i * 0.28,
      duration: 0.6,
      attack: 0.1,
      release: 0.4,
      volume: 0.15,
    });
  }
}
