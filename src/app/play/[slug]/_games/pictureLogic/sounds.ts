// イラストロジックの効果音。絵の具と画用紙のアトリエ。筆をぺたっと置く音、鉛筆の×印、窓の外のアコーディオン。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";

// アコーディオン。少しずれた2つのリードが重なって、ゆっくりうねる
const accordion = (channel: Channel, note: Note, duration: number) =>
  tone(channel, { ...note, type: "sawtooth", duration, attack: 0.04, release: 0.14, cutoff: 5, detune: [-7, 8] });

// なぞって続けて塗るほど、筆の音が少しずつ高くなる
const BRUSH = notes("D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5");

// 筆を画用紙に「ぺたっ」と置く
export function playPaint(step: number) {
  const channel = openChannel({ space: "room", reverb: 0.12 });
  if (!channel) return;
  sweep(channel, { filter: "lowpass", from: 1500, to: 320, duration: 0.09, volume: 0.4, attack: 0.006 });
  strike(channel, { frequency: BRUSH[Math.min(step, BRUSH.length - 1)], volume: 0.13 }, [
    [1, 1, 0.1],
    [2, 0.25, 0.05],
  ]);
}

// 鉛筆で「シャッ、シャッ」と×を書く
export function playCross() {
  const channel = openChannel({ space: "room", reverb: 0.06 });
  if (!channel) return;
  for (const delay of [0, 0.06])
    sweep(channel, { filter: "bandpass", from: 2600, to: 3800, duration: 0.05, volume: 0.16, q: 1.4, delay });
}

// 筆をすべらせて、水入れを「ゴトッ、ピチャッ」
export function playMistake() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  strike(channel, { frequency: 150, volume: 0.34 }, [
    [1, 1, 0.12],
    [1.7, 0.5, 0.07],
  ]);
  sweep(channel, { filter: "bandpass", from: 1900, to: 500, duration: 0.2, volume: 0.35, q: 1.2, delay: 0.07 });
}

// 1列そろった。アコーディオンの短い和音
export function playLine() {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  for (const frequency of notes("F#4 A4 D5")) accordion(channel, { frequency, volume: 0.045 }, 0.14);
}

// 絵が完成した。街角のワルツ
export function playClear() {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  const melody: [string, number, number][] = [
    ["A4", 0, 0.2],
    ["D5", 0.25, 0.2],
    ["F#5", 0.5, 0.2],
    ["A5", 0.75, 0.42],
    ["G5", 1.25, 0.2],
    ["F#5", 1.5, 0.2],
    ["E5", 1.75, 0.2],
    ["D5", 2, 0.9],
  ];
  for (const [name, delay, duration] of melody)
    accordion(channel, { frequency: notes(name)[0], delay, volume: 0.1 }, duration);
  const chords: [string, number][] = [
    ["D3 F#3 A3", 0],
    ["A3 C#4 G4", 1.25],
    ["D3 A3 F#4", 2],
  ];
  for (const [names, delay] of chords)
    for (const frequency of notes(names))
      accordion(channel, { frequency, delay, volume: 0.035 }, delay === 2 ? 0.9 : 0.6);
}
