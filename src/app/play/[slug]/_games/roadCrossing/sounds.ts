// 道路わたりの効果音。リスの冒険。ちょこちょこした足音と鳴き声、車・電車・川の本物らしい音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import type { DeathCause } from "@/app/play/[slug]/_games/roadCrossing/logic";

const sample = createSampler("roadCrossing", { hop: 2, tree: 1, crash: 2, nut: 1 });

// リスの「チッ」
const squeak = (c: Channel, n: Note) => {
  tone(c, { ...n, to: n.frequency * 0.72, type: "triangle", duration: 0.035, attack: 0.004, release: 0.03, cutoff: 4 });
};

// 跳ねた「トッ」。たまに小さく鳴く
export function playHop() {
  const channel = openChannel({ space: "outdoor", reverb: 0.06 });
  if (!channel) return;
  sample(channel, "hop", { volume: 0.2, rate: 1.3 });
  if (Math.random() < 0.2) squeak(channel, { frequency: 2900, volume: 0.035 });
}

// 木にぶつかって進めない
export function playBlocked() {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "tree", { volume: 0.45, rate: 0.9 });
}

// コイン。拾ってほっぺたに入れる「ポコッ、チチッ」
export function playCoin() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "nut", { volume: 0.25, rate: 1.4 });
  strike(channel, { frequency: 1760, volume: 0.09 }, [
    [1, 1, 0.18],
    [2.41, 0.5, 0.1],
  ]);
  run(channel, squeak, [2700, 3300], { step: 0.06, volume: 0.06, delay: 0.06 });
}

// 電車が来る前の踏切「カンカンカン」（2つの鐘がにごって重なる）
export function playBell() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  for (let i = 0; i < 4; i++) {
    for (const f of [698, 745]) {
      strike(channel, { frequency: f, delay: i * 0.21, volume: 0.1 }, [
        [1, 1, 0.28],
        [2.6, 0.5, 0.14],
        [4.3, 0.25, 0.06],
      ]);
    }
  }
}

// やられた。水なら「ドボン」、車なら警笛と急ブレーキ、ほかは長い警笛
export function playDie(cause: DeathCause) {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  if (cause === "water" || cause === "swept") {
    glide(channel, { from: 560, to: 130, duration: 0.14, volume: 0.28 });
    sweep(channel, { filter: "bandpass", from: 3000, to: 450, duration: 0.6, volume: 0.45, attack: 0.02, q: 0.7 });
    for (let i = 0; i < 7; i++)
      glide(channel, { from: 260 + i * 45, to: 420 + i * 60, duration: 0.05, delay: 0.3 + i * 0.085, volume: 0.1 });
    return;
  }
  const train = cause === "train";
  for (const f of train ? [311, 370, 415, 622] : [392, 494]) {
    tone(channel, {
      type: "sawtooth",
      frequency: f,
      to: f * 0.94,
      duration: train ? 0.8 : 0.32,
      volume: 0.075,
      cutoff: 5,
      release: 0.1,
    });
  }
  if (!train)
    tone(channel, {
      type: "sawtooth",
      frequency: 1900,
      to: 1500,
      duration: 0.2,
      volume: 0.035,
      cutoff: 2,
      vibrato: [40, 120],
    });
  sample(channel, "crash", { delay: 0.16, volume: 0.5, rate: 0.8 });
  glide(channel, { from: 150, to: 50, delay: 0.16, duration: 0.25, volume: 0.35 });
  run(channel, squeak, [2300, 1900, 1500], { step: 0.13, volume: 0.07, delay: 0.6 });
}
