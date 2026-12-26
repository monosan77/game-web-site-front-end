// ブロックドロップの効果音。ネオンのアーケード。電子的な動作音と、うなるシンセサイザー。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("blockDrop", { lock: 2, slam: 2, move: 1, turn: 1 });

// ライン消しの始まりの高さ（イ短調）。コンボが続くほど高くなる
const SCALE = notes("A3 C4 D4 E4 G4 A4 C5 D5 E5 G5 A5");

// 3つの音をずらして重ねた、太いシンセサイザー
const synth = (c: Channel, n: Note, duration = 0.11) => {
  tone(c, { ...n, type: "sawtooth", duration, cutoff: 9, cutoffTo: 2, q: 4, detune: [-14, 0, 14], release: 0.14 });
};

// 左右に動いた。押し続けて連続で動くときも鳴るので、小さく短くする
export function playMove() {
  const channel = openChannel({ space: "hall", reverb: 0.05 });
  if (!channel) return;
  sample(channel, "move", { volume: 0.09 });
}

// 回した「チャッ」
export function playRotate() {
  const channel = openChannel({ space: "hall", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "turn", { volume: 0.13 });
  tone(channel, { type: "square", frequency: 440, to: 660, duration: 0.03, volume: 0.022, cutoff: 5 });
}

// ホールド。入れ替わる2音
export function playHold() {
  const channel = openChannel({ space: "hall", reverb: 0.25 });
  if (!channel) return;
  run(channel, (c, n) => synth(c, n, 0.05), notes("E5 A4"), { step: 0.07, volume: 0.045 });
}

// 着地して固定された「カシャッ」
export function playLock() {
  const channel = openChannel({ space: "hall", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "lock", { volume: 0.25, rate: 0.9 });
}

// 一気に落とした「ズンッ」
export function playHardDrop() {
  const channel = openChannel({ space: "hall", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "slam", { volume: 0.6 });
  glide(channel, { from: 210, to: 46, duration: 0.2, volume: 0.38 });
  sweep(channel, { filter: "lowpass", from: 2600, to: 250, duration: 0.12, volume: 0.13 });
}

// ライン消し。明るさの開くシンセが、消した数だけ重なる。4ライン消しは低音のうなりと和音で押し切る
export function playClear(lines: number, combo: number) {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  const base = SCALE[Math.min(Math.max(combo, 0), SCALE.length - 1)];
  const chord = [1, 1.5, 2, 3].slice(0, lines).map((ratio) => base * ratio);
  sweep(channel, { filter: "bandpass", from: 300, to: 7000, duration: 0.3, volume: 0.2, attack: 0.1, q: 3 });
  run(channel, (c, n) => synth(c, n, 0.2), chord, { step: 0.05, volume: 0.075, delay: 0.03 });
  if (lines === 4) {
    glide(channel, { from: 440, to: 40, duration: 0.7, volume: 0.35 });
    for (const f of notes("A3 E4 A4 B4 C5 E5")) {
      tone(channel, {
        type: "sawtooth",
        frequency: f,
        delay: 0.26,
        duration: 0.5,
        volume: 0.05,
        cutoff: 2,
        cutoffTo: 10,
        q: 3,
        detune: [-12, 12],
      });
    }
  }
}

// レベルが上がった。16分音符で駆け上がる
export function playLevelUp() {
  const channel = openChannel({ space: "hall", reverb: 0.35 });
  if (!channel) return;
  run(channel, (c, n) => synth(c, n, 0.045), notes("A4 E5 A5 C5 E5 C6 E5 A5 E6"), {
    step: 0.055,
    volume: 0.05,
    delay: 0.35,
  });
}

// ゲームオーバー。電源が落ちるように沈む
export function playGameOver() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  for (const f of notes("A3 C4 E4 A4")) {
    tone(channel, {
      type: "sawtooth",
      frequency: f,
      to: f / 4,
      delay: 0.1,
      duration: 1.2,
      volume: 0.08,
      cutoff: 8,
      cutoffTo: 2,
      detune: [-10, 10],
    });
  }
  sample(channel, "slam", { delay: 1.25, volume: 0.5, rate: 0.7 });
}
