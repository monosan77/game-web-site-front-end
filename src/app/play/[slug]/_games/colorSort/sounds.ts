// 色水わけの効果音。実験室のガラスびん。水の音と、びんの口を吹いた笛のような音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("colorSort", { bottle: 2, cork: 2 });

// びんの口を吹いた「ボー」。息の音が混ざる
const blow = (c: Channel, n: Note, duration = 0.2) => {
  const delay = n.delay ?? 0;
  tone(c, { ...n, type: "sine", duration, attack: 0.05, release: 0.15 });
  const f = n.frequency;
  sweep(c, {
    filter: "bandpass",
    from: f * 2,
    to: f * 2,
    duration: duration * 2,
    volume: n.volume * 0.9,
    attack: 0.04,
    q: 6,
    delay,
  });
};

// ガラスびんを棒でたたいた音。入っている水の量で高さが変わる
const clinkBottle = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.5],
    [2.32, 0.45, 0.25],
    [4.25, 0.25, 0.1],
  ]);

// ビンを持ち上げた「チンッ」
export function playSelect() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "bottle", { volume: 0.16, rate: 1.2 });
}

// 注げないビンを選んだ。ビン同士がぶつかる
export function playInvalid() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "bottle", { volume: 0.28, rate: 0.75 });
  sample(channel, "bottle", { delay: 0.07, volume: 0.18, rate: 0.7 });
}

// 注ぐ「トクトクトク」。びんが満ちるほど音が高くなる
export function playPour(amount: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  const total = amount * 4 + 3;
  for (let i = 0; i < total; i++) {
    const f = 300 + (i / total) * 420 + Math.random() * 60;
    glide(channel, { from: f, to: f * 1.5, duration: 0.05, delay: 0.12 + i * 0.05, volume: 0.14 });
  }
  sweep(channel, {
    filter: "bandpass",
    from: 500,
    to: 1900,
    duration: 0.25 + amount * 0.18,
    volume: 0.1,
    attack: 0.08,
    q: 2,
    delay: 0.1,
  });
}

// 1色そろった。コルクの「ポンッ」と、びんの響き
export function playComplete() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "cork", { delay: 0.3, volume: 0.4, rate: 0.6 });
  glide(channel, { from: 300, to: 760, duration: 0.06, delay: 0.3, volume: 0.28 });
  run(channel, clinkBottle, notes("E6 B6"), { step: 0.09, volume: 0.1, delay: 0.4 });
}

// ステージクリア。水の量をそろえたびんを順にたたき、最後に3本を吹く
export function playClear() {
  const channel = openChannel({ space: "room", reverb: 0.45 });
  if (!channel) return;
  run(channel, clinkBottle, notes("E5 G#5 B5 C#6 B5 E6"), { step: 0.1, volume: 0.16, delay: 0.4 });
  for (const f of notes("E4 G#4 B4")) blow(channel, { frequency: f, delay: 1, volume: 0.12 }, 0.45);
}

// 1手もどす。水が吸い上がる
export function playUndo() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  for (let i = 0; i < 4; i++) {
    glide(channel, { from: 640 - i * 90, to: 420 - i * 60, duration: 0.05, delay: i * 0.045, volume: 0.13 });
  }
}

// 時間切れ。びんの笛が下がる
export function playTimeUp() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  notes("B4 G4 E4").forEach((f, i) =>
    blow(channel, { frequency: f, delay: i * 0.3, volume: 0.2 }, i === 2 ? 0.6 : 0.18),
  );
}

// 残り時間が少ないとき
export function playTick() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}
