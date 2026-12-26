// パイプつなぎの効果音。地下の配管。鉄の管とバルブ、管の中を走る水。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("pipeConnect", { turn: 2, locked: 1, valve: 1 });

// 鉄の管をたたいた響き。長い管のように、倍音が広く離れる
const pipe = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 1.3],
    [2.76, 0.6, 0.7],
    [5.4, 0.35, 0.35],
    [8.93, 0.15, 0.15],
  ]);

// 管を回した「ガコッ」
export function playRotate() {
  const channel = openChannel({ space: "vast", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "turn", { volume: 0.28, rate: 1.3 });
}

// 水が入っている管は回せない
export function playLocked() {
  const channel = openChannel({ space: "vast", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "locked", { volume: 0.28, rate: 0.8 });
}

// 水が次の管に入った「ゴポッ」。count は何マス目か（少しずつ音が上がる）。crossed は十字を2回目に通ったとき
export function playFlow(count: number, crossed: boolean) {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  const f = 150 * 2 ** (Math.min(count, 36) / 24);
  tone(channel, { type: "sine", frequency: f, to: f * 1.9, duration: 0.09, volume: 0.16, vibrato: [30, 160] });
  sweep(channel, { filter: "bandpass", from: f * 4, to: f * 6, duration: 0.18, volume: 0.13, q: 4, attack: 0.04 });
  if (crossed) run(channel, pipe, notes("D5 A5"), { step: 0.09, volume: 0.11, delay: 0.03 });
}

// 水が出るまで残りわずか
export function playCountdown() {
  const channel = openChannel({ space: "vast", reverb: 0.1 });
  if (!channel) return;
  countdown(channel);
}

// 水が出始めた。バルブがきしみ、水が走る
export function playStart() {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "valve", { volume: 0.6, rate: 0.9 });
  sweep(channel, {
    filter: "bandpass",
    from: 250,
    to: 1500,
    duration: 0.9,
    volume: 0.35,
    attack: 0.3,
    q: 1.5,
    delay: 0.12,
  });
}

// 出口に届いた。水が勢いよく流れ、つながった管が鐘のように鳴る
export function playClear() {
  const channel = openChannel({ space: "vast", reverb: 0.35 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 800, to: 2600, duration: 0.9, volume: 0.22, attack: 0.2 });
  run(channel, pipe, notes("D4 A4 G4 D5 F#5"), { step: 0.15, volume: 0.17 });
  run(channel, pipe, notes("D3 D4 A4"), { step: 0, volume: 0.14, delay: 0.78 });
}

// 水が漏れた。吹き出す水と、鈍い管
export function playLeak() {
  const channel = openChannel({ space: "vast", reverb: 0.3 });
  if (!channel) return;
  sweep(channel, { filter: "highpass", from: 1800, to: 900, duration: 0.9, volume: 0.2, attack: 0.02 });
  for (let i = 0; i < 6; i++)
    glide(channel, { from: 260 + Math.random() * 200, to: 180, duration: 0.07, delay: 0.1 + i * 0.12, volume: 0.15 });
  run(channel, pipe, notes("Eb3 D3"), { step: 0.35, volume: 0.24, delay: 0.25 });
}
