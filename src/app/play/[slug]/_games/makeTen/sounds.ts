// 10をつくるの効果音。そろばん。珠をはじく音と、おもちゃのピアノ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("makeTen", { bead: 3, clear: 2, sweep: 1 });

// おもちゃのピアノ。小さな鉄の棒をたたく、少し調子はずれの音
const toyPiano = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 0.9, 0.35],
    [2.02, 0.25, 0.2],
    [5.1, 0.4, 0.12],
    [8.7, 0.15, 0.05],
  ]);
};

// 囲んだ合計が変わった。珠を1つはじく（ちょうど10なら、ピアノが知らせる）
export function playSum(exact: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "bead", { volume: exact ? 0.2 : 0.13, rate: exact ? 0.75 : 0.6 });
  if (exact) toyPiano(channel, { frequency: 1174.66, volume: 0.12 });
}

// 消した。珠がはじける「パチパチ」（一度に消した数が多いほど長い）
export function playClear(count: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "clear", { volume: 0.28, rate: 0.75 });
  for (let i = 0; i < Math.min(count, 8); i++)
    sample(channel, "bead", { delay: 0.03 + i * 0.035, volume: 0.15, rate: 0.55 + i * 0.06 });
  run(channel, toyPiano, notes("D5 A5 F#5 D6").slice(0, Math.min(4, Math.max(2, count))), { step: 0.07, volume: 0.16 });
}

// 10 にならずに離した。珠を戻す
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "bead", { volume: 0.16, rate: 0.4 });
  sample(channel, "bead", { delay: 0.07, volume: 0.12, rate: 0.36 });
}

// 残り時間が少ない（1秒ごと）
export function playTick() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}

// 終わり。珠を一気に払う「シャーッ」と、おもちゃのピアノ（全部消したときは明るく）
export function playEnd(allCleared: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  sample(channel, "sweep", { volume: 0.32, rate: 0.8 });
  if (allCleared) {
    run(channel, toyPiano, notes("D5 F#5 A5 F#5 A5 D6 A5 D6 F#6"), { step: 0.09, volume: 0.17, delay: 0.2 });
    run(channel, toyPiano, notes("D4 A4 F#5 D6"), { step: 0, volume: 0.12, delay: 1.05 });
  } else {
    run(channel, toyPiano, notes("A5 F#5 G5 E5 D5"), { step: 0.15, volume: 0.18, delay: 0.25 });
  }
}
