// とりで防衛隊の効果音。石と木の砦の攻防戦。弦を放つ音、大砲、氷、呪文と、角笛・バグパイプ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, voice, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, refuse } from "@/app/play/[slug]/_sound/phrases";
import type { TowerKind } from "@/app/play/[slug]/_games/toride/towers";

// 角笛。息が入ってから、太くふくらむ
const horn = (c: Channel, n: Note, duration: number) =>
  tone(c, {
    ...n,
    type: "sawtooth",
    duration,
    attack: 0.09,
    release: 0.22,
    cutoff: 2.2,
    cutoffTo: 4.5,
    detune: [-5, 6],
  });
// バグパイプの旋律管。鼻にかかった音が、切れ目なく続く
const chanter = (c: Channel, n: Note, duration: number) =>
  tone(c, {
    ...n,
    type: "square",
    duration,
    attack: 0.015,
    release: 0.04,
    cutoff: 7,
    q: 3,
    detune: [-4, 5],
    vibrato: [5, 10],
  });
// バグパイプの低い持続音
const drone = (c: Channel, duration: number, volume: number) => {
  for (const frequency of notes("A2 E3")) {
    tone(c, { frequency, volume, type: "sawtooth", duration, attack: 0.12, release: 0.3, cutoff: 6, detune: [-7, 7] });
  }
};
// 木づちで組み立てる音
const mallet = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.09],
    [2.4, 0.5, 0.05],
    [4.1, 0.25, 0.03],
  ]);

// 同じ音が重なってうるさくならないよう、種類ごとに間を空ける
const lastPlayed = new Map<string, number>();
function openEvery(key: string, seconds: number, reverb = 0.12) {
  const channel = openChannel({ space: "outdoor", reverb });
  if (!channel || channel.now - (lastPlayed.get(key) ?? -1) < seconds) return null;
  lastPlayed.set(key, channel.now);
  return channel;
}

export function playFire(kind: TowerKind) {
  const channel = openEvery(kind, { archer: 0.09, cannon: 0.12, ice: 0.16, magic: 0.14 }[kind]);
  if (!channel) return;
  if (kind === "archer") {
    // 弦が鳴り、矢が風を切る
    glide(channel, { from: 260, to: 130, duration: 0.05, volume: 0.09 });
    sweep(channel, { filter: "bandpass", from: 2400, to: 1200, duration: 0.09, volume: 0.07, q: 2 });
  } else if (kind === "cannon") {
    glide(channel, { from: 150, to: 45, duration: 0.16, volume: 0.24 });
    sweep(channel, { filter: "lowpass", from: 1400, to: 200, duration: 0.18, volume: 0.14 });
  } else if (kind === "ice") {
    strike(channel, { frequency: 2100, volume: 0.035 }, [
      [1, 1, 0.16],
      [2.76, 0.5, 0.09],
    ]);
    sweep(channel, { filter: "highpass", from: 3500, to: 6500, duration: 0.12, volume: 0.03 });
  } else {
    tone(channel, { frequency: 440, to: 1320, volume: 0.05, type: "triangle", duration: 0.12, release: 0.12 });
    tone(channel, { frequency: 663, to: 1990, volume: 0.03, type: "sine", duration: 0.12, release: 0.16 });
  }
}

export function playBlast() {
  const channel = openEvery("blast", 0.1, 0.25);
  if (!channel) return;
  glide(channel, { from: 110, to: 34, duration: 0.24, volume: 0.26 });
  sweep(channel, { filter: "lowpass", from: 2200, to: 160, duration: 0.3, volume: 0.2 });
}

export function playDie(big: boolean) {
  const channel = openEvery("die", big ? 0 : 0.07);
  if (!channel) return;
  voice(channel, {
    frequency: big ? 200 : 520,
    to: big ? 90 : 300,
    duration: big ? 0.45 : 0.09,
    volume: big ? 0.2 : 0.07,
    from: "u",
    into: "o",
  });
}

export function playBuild() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  for (const [delay, frequency] of [
    [0, 330],
    [0.09, 330],
    [0.2, 220],
  ])
    mallet(channel, { frequency, delay, volume: 0.2 });
}

export function playUpgrade(evolved: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  mallet(channel, { frequency: 294, volume: 0.16 });
  const melody = notes(evolved ? "A4 C#5 E5 A5" : "A4 E5");
  melody.forEach((frequency, i) =>
    chanter(channel, { frequency, delay: 0.06 + i * 0.09, volume: 0.045 }, i === melody.length - 1 ? 0.3 : 0.08),
  );
  if (evolved) drone(channel, 0.6, 0.03);
}

export function playSell() {
  const channel = openChannel({ space: "outdoor", reverb: 0.1 });
  if (!channel) return;
  mallet(channel, { frequency: 220, volume: 0.16 });
  mallet(channel, { frequency: 165, delay: 0.08, volume: 0.16 });
}

export function playRefuse() {
  const channel = openChannel();
  if (channel) refuse(channel);
}

// 波が来る。遠くの角笛
export function playWave(boss: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  const [low, high] = notes(boss ? "D3 Ab3" : "A3 E4");
  horn(channel, { frequency: low, volume: 0.1 }, 0.35);
  horn(channel, { frequency: high, delay: 0.38, volume: 0.12 }, boss ? 1 : 0.55);
}

// 城に入られた。門が重く鳴る
export function playLeak() {
  const channel = openEvery("leak", 0.15, 0.3);
  if (!channel) return;
  strike(channel, { frequency: 98, volume: 0.4 }, [
    [1, 1, 0.5],
    [1.48, 0.6, 0.3],
    [2.7, 0.3, 0.15],
  ]);
  sweep(channel, { filter: "lowpass", from: 900, to: 150, duration: 0.2, volume: 0.2 });
}

// 守りきった。バグパイプの行進
export function playWon() {
  const channel = openChannel({ space: "outdoor", reverb: 0.3 });
  if (!channel) return;
  drone(channel, 2, 0.035);
  const melody = notes("A4 B4 C#5 E5 A5 F#5 E5 C#5 E5 A5");
  const beats = [1, 1, 1, 1, 2, 1, 1, 1, 1, 4];
  let at = 0.08;
  melody.forEach((frequency, i) => {
    const length = beats[i] * 0.13;
    chanter(channel, { frequency, delay: at, volume: 0.055 }, length * 0.92);
    at += length;
  });
}

// 守りきれなかった。角笛が力なく下がる
export function playLost() {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  notes("E4 D4 C4 A3").forEach((frequency, i) =>
    horn(channel, { frequency, delay: i * 0.3, volume: 0.09 }, i === 3 ? 0.9 : 0.24),
  );
}
