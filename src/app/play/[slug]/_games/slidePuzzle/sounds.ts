// スライドパズルの効果音。朝焼けの山の湖。木のパネルと、木の笛（オカリナ）。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("slidePuzzle", { stop: 2, slide: 1 });

// オカリナ。まっすぐな音に、息のかすれが混ざる
const ocarina = (c: Channel, n: Note, duration = 0.17) => {
  tone(c, { ...n, type: "sine", duration, attack: 0.03, release: 0.12, vibrato: [5, 16] });
  tone(c, { ...n, frequency: n.frequency * 3, volume: n.volume * 0.06, type: "sine", duration, attack: 0.03 });
  const f = n.frequency;
  sweep(c, {
    filter: "bandpass",
    from: f * 1.5,
    to: f * 2,
    duration: 0.09,
    volume: n.volume * 0.5,
    q: 3,
    delay: n.delay,
  });
};

// パネルがすべって止まる「スーッ、コトン」（動いた数が多いほど少し重い）
export function playSlide(count: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  const weight = Math.min(count, 4);
  sweep(channel, { filter: "bandpass", from: 420, to: 760, duration: 0.11, volume: 0.35, attack: 0.03, q: 2 });
  sample(channel, "stop", { delay: 0.08, volume: 0.35 + weight * 0.06, rate: 1.9 - weight * 0.15 });
  strike(channel, { frequency: 470 - weight * 35, delay: 0.08, volume: 0.14 }, [
    [1, 1, 0.06],
    [2.5, 0.4, 0.03],
  ]);
}

// 動かせないところを押した。木のパネルが枠の中で「カタカタ」と揺れる
export function playBlocked() {
  const channel = openChannel({ space: "outdoor", reverb: 0.08 });
  if (!channel) return;
  sample(channel, "slide", { volume: 0.2, rate: 0.8 });
  [0, 0.07].forEach((delay, i) =>
    strike(channel, { frequency: 340 - i * 45, delay, volume: 0.1 }, [
      [1, 1, 0.05],
      [2.5, 0.4, 0.02],
    ]),
  );
}

// そろった。湖の向こうから返るオカリナ
export function playClear() {
  const channel = openChannel({ space: "outdoor", reverb: 0.6 });
  if (!channel) return;
  const melody: [string, number, number][] = [
    ["B4", 0, 0.14],
    ["E5", 0.17, 0.14],
    ["F#5", 0.34, 0.14],
    ["G5", 0.51, 0.3],
    ["F#5", 0.85, 0.12],
    ["B5", 1, 0.75],
  ];
  for (const [name, delay, duration] of melody)
    ocarina(channel, { frequency: notes(name)[0], delay, volume: 0.17 }, duration);
  ocarina(channel, { frequency: 659.25, delay: 1, volume: 0.1 }, 0.75);
}
