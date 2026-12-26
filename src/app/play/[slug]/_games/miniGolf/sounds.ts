// ミニゴルフの効果音。晴れたコース。カップに落ちる音、拍手、アコースティックギター。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pluck, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("miniGolf", { putt: 2, wall: 2, cup: 2, bumper: 1 });

// アコースティックギター
const guitar = (c: Channel, n: Note) => pluck(c, { ...n, decay: 1.5, brightness: 0.42 });

// ギャラリーの拍手
const applause = (channel: Channel, claps: number, delay: number) => {
  for (let i = 0; i < claps; i++) {
    const f = 900 + Math.random() * 1400;
    sweep(channel, {
      filter: "bandpass",
      from: f,
      to: f,
      duration: 0.03,
      volume: 0.07 + Math.random() * 0.12,
      q: 1.5,
      delay: delay + Math.random() * claps * 0.022,
    });
  }
};

// 打った「カッ」。強いほど大きい
export function playPutt(power: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "putt", { volume: 0.18 + power * 0.25, rate: 0.75 + power * 0.15 });
  strike(channel, { frequency: 1050, volume: 0.1 + power * 0.1 }, [
    [1, 1, 0.04],
    [2.9, 0.4, 0.02],
  ]);
}

// 壁に当たった
export function playWall(impact: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "wall", { volume: Math.min(0.45, 0.08 + impact / 1600), rate: 1.4 });
}

// カップのふちをなめた「カラッ」
export function playLip() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "cup", { volume: 0.14, rate: 1.7 });
}

// カップイン「カコン、コロコロ」。打数が少ないほど、ギターと拍手が長くなる
export function playCup(good: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "cup", { volume: 0.45, rate: 0.95 });
  strike(channel, { frequency: 370, volume: 0.16 }, [
    [1, 1, 0.12],
    [2.4, 0.5, 0.06],
  ]);
  const phrase = notes("D4 F#4 A4 D5 E5 F#5").slice(0, 3 + good);
  run(channel, guitar, phrase, { step: 0.09, volume: 0.24, delay: 0.32 });
  applause(channel, 8 + good * 16, 0.4);
}

// コースの外に出た
export function playOut() {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  run(channel, guitar, notes("A3 G3 E3"), { step: 0.16, volume: 0.3 });
}

// 池に落ちた「ドボン」
export function playSplash() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  glide(channel, { from: 420, to: 110, duration: 0.16, volume: 0.3 });
  sweep(channel, { filter: "lowpass", from: 5000, to: 500, duration: 0.45, volume: 0.32, attack: 0.03 });
  for (let i = 0; i < 4; i++)
    glide(channel, { from: 300 + i * 70, to: 520 + i * 90, duration: 0.06, delay: 0.32 + i * 0.09, volume: 0.12 });
}

// バンパーで跳ねた「ボヨン」
export function playBumper() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "bumper", { volume: 0.16, rate: 1.3 });
  tone(channel, {
    type: "triangle",
    frequency: 300,
    to: 480,
    duration: 0.18,
    volume: 0.16,
    cutoff: 5,
    vibrato: [22, 140],
  });
}

// ワープ。土管をくぐる
export function playWarp() {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  for (let i = 0; i < 6; i++) {
    tone(channel, {
      type: "triangle",
      frequency: 260 + i * 70,
      to: 180 + i * 70,
      delay: i * 0.05,
      duration: 0.03,
      volume: 0.13,
      cutoff: 4,
    });
  }
}
