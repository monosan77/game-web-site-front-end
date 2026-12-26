// ブロックパズルの効果音。机の上の積み木。木の手触りと、親指ピアノの素朴な音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("blockPuzzle", { place: 3, pick: 2 });

// 親指ピアノ（カリンバ）。丸い音に、金属の歯のかすかな響きが混ざる
const kalimba = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 0.65],
    [2.01, 0.12, 0.3],
    [5.4, 0.22, 0.07],
    [6.9, 0.1, 0.04],
  ]);
};

// ライン消しの始まりの高さ（ヘ長調）。コンボが続くほど高くなる
const SCALE = notes("F4 G4 A4 C5 D5 F5 G5 A5 C6 D6 F6");

// ピースを持ち上げたときの「コッ」
export function playPickUp() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "pick", { volume: 0.2, rate: 1.3 });
}

// 置いたときの「コトッ」
export function playPlace() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "place", { volume: 0.45 });
}

// 置けない場所で離した。木がこつんと戻る
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "place", { volume: 0.2, rate: 0.7 });
  sample(channel, "place", { delay: 0.09, volume: 0.14, rate: 0.65 });
}

// ライン消し。積み木がカタカタと外れ、カリンバが交互に跳ねる
export function playClear(lines: number, combo: number) {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  const start = Math.min(Math.max(combo - 1, 0), SCALE.length - 1);
  for (let i = 0; i < 4 + lines * 2; i++)
    sample(channel, "pick", { delay: i * 0.035, volume: 0.1, rate: 1.1 + i * 0.05 });
  const phrase = [0, 2, 1, 3, 2, 4].slice(0, lines + 2).map((step) => SCALE[Math.min(start + step, SCALE.length - 1)]);
  run(channel, kalimba, phrase, { step: 0.075, volume: 0.24 });
}

// 全消し。両手で弾くカリンバ
export function playAllClear() {
  const channel = openChannel({ space: "room", reverb: 0.5 });
  if (!channel) return;
  run(channel, kalimba, notes("F5 C6 A5 D6 C6 F6"), { step: 0.09, volume: 0.2, delay: 0.3 });
  run(channel, kalimba, notes("F4 A4 C5"), { step: 0.18, volume: 0.18, delay: 0.3 });
}

// 置ける場所がなくなった。カリンバがゆっくり止まる
export function playGameOver() {
  const channel = openChannel({ space: "room", reverb: 0.5 });
  if (!channel) return;
  [0, 0.2, 0.44, 0.76].forEach((delay, i) => {
    kalimba(channel, { frequency: notes("C5 A4 G4 F4")[i], delay: 0.2 + delay, volume: 0.24 });
  });
  run(channel, kalimba, notes("F3 C4"), { step: 0, volume: 0.16, delay: 0.96 });
}
