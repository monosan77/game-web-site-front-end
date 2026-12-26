// 二角取りの効果音。中国の茶館。麻雀牌の音と、古筝・銅鑼。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, strike, sweep, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("nikakudori", { tile: 4, shuffle: 1 });

// 古筝。はじいたあと、弦を押して高さを揺らす
const guzheng = (c: Channel, n: Note) => pluck(c, { ...n, decay: 1.1, brightness: 0.8, bend: 0.965 });

// 銅鑼。低い響きから、金属のざわめきが広がる
const gong = (channel: Channel, volume: number, delay = 0) => {
  strike(channel, { frequency: 98, delay, volume }, [
    [1, 1, 2.4],
    [1.52, 0.6, 2],
    [2.27, 0.5, 1.8],
    [3.61, 0.4, 1.4],
    [5.33, 0.3, 1],
    [7.9, 0.2, 0.7],
  ]);
  sweep(channel, {
    filter: "bandpass",
    from: 700,
    to: 3200,
    duration: 1.2,
    volume: volume * 0.35,
    attack: 0.25,
    delay,
  });
};

// 五声音階。残りの牌が減るほど高くなる
const SCALE = notes("D4 E4 G4 A4 B4 D5 E5 G5 A5 B5 D6");

// 牌を選んだ「カチッ」
export function playSelect() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "tile", { volume: 0.25, rate: 0.9 });
}

// ペアを消した。牌を打ち合わせる音と、古筝（progress: 0 → 1）
export function playMatch(progress: number) {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  const step = Math.min(Math.floor(progress * SCALE.length), SCALE.length - 2);
  sample(channel, "tile", { volume: 0.32, rate: 1.05 });
  sample(channel, "tile", { delay: 0.055, volume: 0.24, rate: 1.2 });
  run(channel, guzheng, [SCALE[step], SCALE[step + 1]], { step: 0.07, volume: 0.2, delay: 0.03 });
}

// ミス。牌が台に倒れる
export function playMistake() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "tile", { volume: 0.32, rate: 0.55 });
  guzheng(channel, { frequency: 116.54, delay: 0.04, volume: 0.3 });
}

// ヒント。弦をなでる
export function playHint() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  run(channel, guzheng, notes("A4 B4 D5 E5 G5"), { step: 0.03, volume: 0.13 });
}

// 手詰まりでシャッフルした「ジャラジャラ」（牌をかき混ぜる音）
export function playShuffle() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "shuffle", { volume: 0.32, rate: 0.7 });
  for (let i = 0; i < 16; i++) {
    sample(channel, "tile", {
      delay: i * 0.05 + Math.random() * 0.04,
      volume: 0.1 + Math.random() * 0.12,
      rate: 0.7 + Math.random() * 0.5,
    });
  }
}

// クリア。古筝の流れるような上りと、銅鑼
export function playClear() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, guzheng, notes("D4 E4 G4 A4 B4 D5 E5 G5 A5 B5 D6"), { step: 0.045, volume: 0.18 });
  gong(channel, 0.2, 0.55);
  run(channel, guzheng, notes("D3 A3 D4 G4 D5"), { step: 0.02, volume: 0.2, delay: 0.58 });
}
