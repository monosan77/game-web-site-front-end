// なかまはずれ探しの効果音。昔の探偵もの。忍び足のピチカートと、ひらめきのミュートトランペット。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { brass, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";

// 弦を指ではじいた、短く乾いた音（ピチカート）
const pizzicato = (c: Channel, n: Note) =>
  tone(c, { ...n, type: "triangle", duration: 0.03, attack: 0.004, release: 0.22, cutoff: 7, cutoffTo: 2 });
// 筒を付けたトランペットの、短いひと吹き
const trumpet = (c: Channel, n: Note) => brass(c, { ...n, duration: 0.09 });

// 忍び足の音階（ニ短調のブルース）。見つけるたびに1段上がる
const STEPS = notes("D4 F4 G4 Ab4 A4 C5 D5 F5 G5 Ab5 A5 C6");

// 見つけた。2つはじいて「これだ」。レベルの中で進むほど高くなる
export function playFound(found: number) {
  const channel = openChannel({ space: "room", reverb: 0.22 });
  if (!channel) return;
  const at = found % (STEPS.length - 2);
  run(channel, pizzicato, [STEPS[at], STEPS[at + 2]], { step: 0.075, volume: 0.3 });
}

// まちがい。トランペットが「ワワッ」とずっこける
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  for (const [frequency, delay] of [
    [233.08, 0],
    [174.61, 0.13],
  ]) {
    tone(channel, {
      type: "sawtooth",
      frequency,
      to: frequency * 0.9,
      delay,
      duration: 0.1,
      volume: 0.09,
      cutoff: 2,
      cutoffTo: 5,
      release: 0.05,
    });
  }
}

// レベルが上がった。ひらめきのひと吹き
export function playLevelUp() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, trumpet, notes("A4 D5 F5 A5"), { step: 0.08, volume: 0.07, delay: 0.16 });
}

// 答えのマスがゆれて教える。そっと2回はじく
export function playHint() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, pizzicato, notes("A5 A5"), { step: 0.12, volume: 0.13 });
}

// カウントと、残りわずか
export function playTick(high = false) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel, high);
}

// タイムアップ。忍び足で下りてきて、「事件解決」の和音で終わる
export function playTimeUp() {
  const channel = openChannel({ space: "hall", reverb: 0.3 });
  if (!channel) return;
  run(channel, pizzicato, notes("D5 C5 A4 Ab4 G4 F4"), { step: 0.13, volume: 0.26 });
  for (const frequency of notes("D4 A4 D5 F#5"))
    brass(channel, { frequency, delay: 0.86, duration: 0.5, volume: 0.06 });
}
