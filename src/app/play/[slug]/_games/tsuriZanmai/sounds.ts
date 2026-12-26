// つりざんまいの効果音。海辺の釣り。水しぶき、竿先の鈴、リール、のどかなハーモニカ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pluck, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("tsuriZanmai", { reel: 1, flap: 1 });

// ハーモニカ。2枚のリードがわずかにずれて震える
const harmonica = (c: Channel, n: Note, duration = 0.16) => {
  tone(c, {
    ...n,
    type: "sawtooth",
    duration,
    attack: 0.04,
    release: 0.1,
    cutoff: 4,
    detune: [-9, 9],
    vibrato: [5.5, 22],
  });
};
// 竿先の鈴
const rodBell = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.22],
    [1.52, 0.7, 0.18],
    [2.63, 0.4, 0.1],
  ]);

// 水面を破る音。size が大きいほど派手
const splashWater = (channel: Channel, size: number, delay = 0) => {
  glide(channel, {
    from: 480 - size * 160,
    to: 170 - size * 60,
    duration: 0.12 + size * 0.05,
    delay,
    volume: 0.16 + size * 0.14,
  });
  sweep(channel, {
    filter: "bandpass",
    from: 2600,
    to: 700,
    duration: 0.25 + size * 0.45,
    volume: 0.18 + size * 0.24,
    attack: 0.02,
    q: 0.6,
    delay,
  });
};

// しかけを投げた。竿が風を切り、糸が出て「ポチャン」
export function playCast() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 500, to: 2300, duration: 0.16, volume: 0.25, attack: 0.07, q: 2 });
  splashWater(channel, 0.1, 0.24);
}

// フェイントの「ちょん」。鈴がかすかに鳴る
export function playNibble() {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  rodBell(channel, { frequency: 2349, volume: 0.05 });
  glide(channel, { from: 320, to: 460, duration: 0.05, volume: 0.1 });
}

// うきが沈んだ。鈴が激しく「チリリリン」
export function playBite() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  for (let i = 0; i < 6; i++) rodBell(channel, { frequency: i % 2 ? 2637 : 2349, delay: i * 0.045, volume: 0.13 });
  glide(channel, { from: 420, to: 150, duration: 0.13, volume: 0.28 });
}

// 合わせた。竿が大きくしなる
export function playHook() {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 700, to: 2900, duration: 0.2, volume: 0.32, attack: 0.05, q: 2.5 });
  tone(channel, {
    type: "triangle",
    frequency: 95,
    to: 180,
    duration: 0.2,
    volume: 0.22,
    cutoff: 6,
    vibrato: [18, 90],
  });
}

// リールの「カリカリ」（張りが強いほど高い）
export function playClick(tension: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.03 });
  if (!channel) return;
  sample(channel, "reel", { volume: 0.07, rate: 0.7 + tension * 0.006 });
}

// 糸が切れた「ピンッ」
export function playSnap() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  pluck(channel, { frequency: 1480, decay: 0.3, brightness: 1, bend: 1.25, volume: 0.36 });
  sweep(channel, { filter: "highpass", from: 3000, to: 7000, duration: 0.12, volume: 0.16 });
}

// 逃げられた・早すぎた。小さな水音とハーモニカのため息
export function playMiss() {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  splashWater(channel, 0.15);
  harmonica(channel, { frequency: 392, delay: 0.15, volume: 0.07 });
  tone(channel, {
    type: "sawtooth",
    frequency: 370,
    to: 311,
    delay: 0.36,
    duration: 0.35,
    volume: 0.07,
    cutoff: 4,
    detune: [-9, 9],
    vibrato: [5, 30],
  });
}

// 釣れた。魚が水から上がって跳ねる（大物ほど派手で長い）
export function playCatch(big: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  splashWater(channel, big ? 1 : 0.45);
  for (let i = 0; i < (big ? 6 : 3); i++) sample(channel, "flap", { delay: 0.25 + i * 0.09, volume: 0.5, rate: 2.4 });
  const melody = notes(big ? "G4 C5 E5 G5 E5 G5" : "G4 C5 E5");
  melody.forEach((f, i) =>
    harmonica(channel, { frequency: f, delay: 0.25 + i * 0.13, volume: 0.075 }, i === melody.length - 1 ? 0.5 : 0.09),
  );
}

// 残りわずか
export function playTick(high = false) {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  countdown(channel, high);
}

// タイムアップ。港に帰る船の汽笛
export function playTimeUp() {
  const channel = openChannel({ space: "outdoor", reverb: 0.5 });
  if (!channel) return;
  for (const f of [146.83, 185, 220]) {
    tone(channel, {
      type: "sawtooth",
      frequency: f,
      duration: 0.9,
      attack: 0.12,
      release: 0.3,
      volume: 0.08,
      cutoff: 3.5,
      detune: [-5, 5],
    });
  }
  sweep(channel, { filter: "bandpass", from: 500, to: 500, duration: 1.2, volume: 0.12, attack: 0.1 });
}
