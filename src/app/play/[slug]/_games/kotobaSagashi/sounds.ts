// ことばさがしの効果音。図書室の絵本。ページの音と、弦を指ではじくやさしい音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("kotobaSagashi", { found: 2, close: 1, place: 1 });

// 弦を指ではじいた音（ピチカート）
const pizzicato = (c: Channel, n: Note) => {
  pluck(c, { ...n, decay: 0.28, brightness: 0.16 });
  tone(c, { ...n, volume: n.volume * 0.25, type: "triangle", duration: 0.03, release: 0.12, cutoff: 3 });
};
// 弓で弾いた弦のやわらかい和音
const bowed = (c: Channel, n: Note) => {
  tone(c, {
    ...n,
    type: "sawtooth",
    duration: 0.5,
    attack: 0.12,
    release: 0.35,
    cutoff: 2.5,
    detune: [-7, 6],
    vibrato: [5.5, 10],
  });
};

// なぞって1マス進んだ。長くなぞるほど上がる
export function playTrace(length: number) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  const scale = notes("G4 A4 B4 D5 E5 G5 A5 B5 D6 E6 G6");
  pizzicato(channel, { frequency: scale[Math.min(length, 10)], volume: 0.2 });
}

// 見つけた。ページがめくれて、次の言葉へ
export function playFound() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "found", { volume: 0.32 });
  run(channel, pizzicato, notes("G5 B5 D6 B5 G6"), { step: 0.075, volume: 0.22, delay: 0.05 });
}

// はずれ
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  run(channel, pizzicato, notes("D4 C#4"), { step: 0.12, volume: 0.26 });
}

// クリア。絵本の終わりの、弦の合奏
export function playClear() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, pizzicato, notes("D5 G5 B5 A5 D5 F#5 G5"), { step: 0.11, volume: 0.22 });
  run(channel, bowed, notes("G3 D4 B4 G5"), { step: 0, volume: 0.06, delay: 0.75 });
  sample(channel, "place", { delay: 1.4, volume: 0.18 });
}

// 残りわずか
export function playTick(high = false) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel, high);
}

// 時間切れ。本を閉じる
export function playTimeUp() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, bowed, notes("B3 F#4 D5"), { step: 0, volume: 0.06 });
  run(channel, bowed, notes("G3 D4 B4"), { step: 0, volume: 0.06, delay: 0.6 });
  sample(channel, "close", { delay: 1.25, volume: 0.35 });
}
