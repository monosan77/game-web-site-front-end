// 2048の効果音。電子ピアノ。数字が大きくなるほど、和音が豊かになる。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { fm, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("game2048", { stop: 1, slide: 1 });

// 電子ピアノ。鐘のような打鍵のあと、やわらかく伸びる
const rhodes = (c: Channel, n: Note) => {
  fm(c, { ...n, ratio: 1, index: 1.1, decay: 1.1 });
  fm(c, { ...n, volume: n.volume * 0.18, ratio: 14, index: 0.4, decay: 0.16 });
};

// 合体した数字ごとの根音と和音（4 から順に）。数字が倍になるごとに、和音の響きが1段ずつ開いていく
const CHORDS = [
  "Db4",
  "Eb4",
  "F4 Ab4",
  "Gb4 Bb4",
  "Ab4 C5",
  "Bb3 F4 Db5",
  "Gb3 Db4 F4 Bb4",
  "Ab3 Eb4 Gb4 C5",
  "Db4 F4 Ab4 C5 Eb5",
  "Gb3 Db4 F4 Ab4 Bb4 F5",
  "Db3 Ab3 F4 C5 Eb5 Ab5",
  "Db3 Ab3 Eb4 F4 C5 F5 Ab5",
].map(notes);

// タイルがすべって止まる「スッ、コッ」
export function playSlide() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "slide", { volume: 0.3, rate: 2.4 });
  sample(channel, "stop", { delay: 0.07, volume: 0.09, rate: 1.4 });
}

// 合体した。value はこの手でできた一番大きな数字、count は合体した数
export function playMerge(value: number, count: number) {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  const chord = CHORDS[Math.min(Math.max(Math.log2(value) - 2, 0), CHORDS.length - 1)];
  sample(channel, "stop", { delay: 0.07, volume: 0.12, rate: 1.1 });
  run(channel, rhodes, chord, { step: 0.018, volume: 0.24 / Math.sqrt(chord.length), delay: 0.08 });
  if (count >= 2) rhodes(channel, { frequency: chord[chord.length - 1] * 1.5, delay: 0.17, volume: 0.07 });
}

// 2048 に到達した。電子ピアノの流れるようなフレーズ
export function playWin() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, rhodes, notes("Ab4 C5 Eb5 F5 Ab5 C6"), { step: 0.09, volume: 0.14, delay: 0.25 });
  run(channel, rhodes, notes("Gb3 Db4 F4 Bb4"), { step: 0.02, volume: 0.12, delay: 0.25 });
  run(channel, rhodes, notes("Db3 Ab3 F4 C5 Eb5 Ab5"), { step: 0.025, volume: 0.13, delay: 0.85 });
}

// 動かせなくなった。解決しないまま静かに止まる和音
export function playGameOver() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, rhodes, notes("Bb3 Db4 F4 Ab4"), { step: 0.02, volume: 0.13, delay: 0.2 });
  run(channel, rhodes, notes("A3 C4 Eb4 G4"), { step: 0.02, volume: 0.12, delay: 0.65 });
  run(channel, rhodes, notes("Ab3 B3 D4 F4"), { step: 0.04, volume: 0.11, delay: 1.1 });
}
