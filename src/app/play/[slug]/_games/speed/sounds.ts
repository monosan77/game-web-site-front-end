// スピードの効果音。フラメンコの酒場。手拍子とカスタネット、かき鳴らすギター。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, strike, sweep, type Partials } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";

// カスタネット（硬い木を合わせた、短く高い響き）
const CASTANET: Partials = [
  [1, 1, 0.045],
  [1.52, 0.6, 0.03],
  [2.9, 0.35, 0.015],
];
const castanet = (c: Channel, frequency: number, volume: number, delay = 0) =>
  strike(c, { frequency, volume, delay }, CASTANET);

// 手拍子（手のひらが重なる、こもった「パン」）
function clap(c: Channel, volume: number, delay = 0) {
  for (const [late, level] of [
    [0, 0.6],
    [0.011, 1],
  ])
    sweep(c, {
      filter: "bandpass",
      from: 1500,
      to: 900,
      duration: 0.07,
      volume: volume * level,
      q: 1.4,
      delay: delay + late,
    });
}

const guitar = (c: Channel, frequency: number, volume: number, delay: number, decay = 0.9) =>
  pluck(c, { frequency, volume, delay, decay, brightness: 0.62 });
// 弦を低いほうから順にかき鳴らす
const strum = (c: Channel, chord: string, volume: number, delay = 0, decay = 1.2) =>
  notes(chord).forEach((frequency, i) => guitar(c, frequency, volume, delay + i * 0.014, decay));

// スペイン風の音階（ホ調フリギア）。続けて出すほど上がる
const SCALE = notes("E4 F4 G#4 A4 B4 C5 D5 E5 F5 G#5 A5 B5");

// 自分が札を出した。カスタネットとギターの1音
export function playCard(streak: number) {
  const c = openChannel({ space: "room", reverb: 0.18, pan: 0.1 });
  if (!c) return;
  castanet(c, 1250, 0.24);
  guitar(c, SCALE[Math.min(streak, SCALE.length - 1)], 0.2, 0.01, 0.5);
}

// 相手が札を出した。離れたところの、低いカスタネット
export function playRivalCard() {
  const c = openChannel({ space: "room", reverb: 0.3, pan: -0.25 });
  if (!c) return;
  castanet(c, 760, 0.11);
}

// お手つき。弦を押さえそこねて、にごった音
export function playFoul() {
  const c = openChannel({ space: "room", reverb: 0.1 });
  if (!c) return;
  for (const frequency of notes("E2 F2 A#2")) pluck(c, { frequency, volume: 0.24, decay: 0.16, brightness: 0.3 });
}

// 「せーの」の手拍子（タン・タン）
export function playCall() {
  const c = openChannel({ space: "room", reverb: 0.25 });
  if (!c) return;
  clap(c, 0.3);
  clap(c, 0.3, 0.3);
}

// 台札をめくる
export function playFlip() {
  const c = openChannel({ space: "room", reverb: 0.25 });
  if (!c) return;
  clap(c, 0.42);
  strum(c, "E3 B3 E4 G#4", 0.1, 0, 0.5);
}

// 相手に勝った。カスタネットの連打から「オレ！」の和音
export function playWin() {
  const c = openChannel({ space: "hall", reverb: 0.25 });
  if (!c) return;
  for (let i = 0; i < 6; i++) castanet(c, 1150 + (i % 2) * 160, 0.08 + i * 0.022, i * 0.055);
  strum(c, "A2 E3 A3 C4 E4", 0.13, 0.36, 0.35);
  strum(c, "G2 D3 G3 B3 G4", 0.13, 0.56, 0.35);
  strum(c, "E2 B2 E3 G#3 B3 E4", 0.17, 0.78, 1.8);
  clap(c, 0.36, 0.78);
}

// 負けた。ギターが下りてきて、静かに終わる
export function playLose() {
  const c = openChannel({ space: "hall", reverb: 0.3 });
  if (!c) return;
  ["A2 E3 A3 C4", "G2 D3 G3 B3", "F2 C3 F3 A3", "E2 B2 E3 G#3"].forEach((chord, i) =>
    strum(c, chord, 0.15 - i * 0.015, i * 0.34, i === 3 ? 1.8 : 0.6),
  );
}

// いちばん強い相手に勝った
export function playChampion() {
  playWin();
  const c = openChannel({ space: "hall", reverb: 0.3 });
  if (!c) return;
  for (let i = 0; i < 12; i++) castanet(c, 1100 + (i % 3) * 140, 0.14, 1.25 + i * 0.07);
  strum(c, "A2 E3 A3 C#4 E4 A4", 0.18, 2.12, 2.2);
  for (const delay of [1.25, 1.53, 1.81, 2.12]) clap(c, 0.34, delay);
}
