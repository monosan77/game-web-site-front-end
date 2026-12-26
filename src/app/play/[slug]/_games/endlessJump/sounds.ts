// エンドレスジャンプの効果音。外を走る冒険。ばねのように跳ねる音と、ウクレレ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pluck, strike, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import type { MissCause } from "@/app/play/[slug]/_games/endlessJump/logic";

const sample = createSampler("endlessJump", { land: 2, coin: 1, crash: 1 });

const ukulele = (c: Channel, n: Note) => pluck(c, { ...n, decay: 0.55, brightness: 0.35 });

// ジャンプの「ビヨン」。ばねが伸びて震える。二段ジャンプは高い音
export function playJump(double: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  const base = double ? 330 : 210;
  tone(channel, {
    type: "triangle",
    frequency: base,
    to: base * 2.1,
    duration: 0.16,
    volume: 0.16,
    cutoff: 5,
    vibrato: [28, 90],
  });
}

// 着地の「ザッ」と、ばねが縮む「ブヨン」。高いところから落ちたほど強く
export function playLand(impact: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.08 });
  if (!channel) return;
  const strength = Math.min(1, impact / 1200);
  if (strength < 0.35) return;
  sample(channel, "land", { volume: 0.4 * strength });
  tone(channel, {
    type: "triangle",
    frequency: 190,
    to: 105,
    duration: 0.13,
    volume: 0.13 * strength,
    cutoff: 4,
    vibrato: [30, 80],
  });
}

// コインの「チャリッ」
export function playCoin() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "coin", { volume: 0.22, rate: 1.7 });
  strike(channel, { frequency: 2217, volume: 0.07 }, [
    [1, 1, 0.3],
    [1.49, 0.8, 0.35],
    [2.6, 0.3, 0.1],
  ]);
}

// 新しいエリアに着いた。ウクレレの「ジャカジャカ、ジャーン」
export function playArea() {
  const channel = openChannel({ space: "outdoor", reverb: 0.3 });
  if (!channel) return;
  const chords = ["G4 C5 E5 A5", "G4 C5 E5 A5", "A4 D5 F#5 B5"];
  chords.forEach((chord, i) => {
    run(channel, ukulele, notes(chord), { step: i === 2 ? 0.022 : 0.012, volume: 0.18, delay: [0, 0.14, 0.32][i] });
  });
}

// ミス。穴に落ちたときは遠ざかる口笛、ぶつかったときは「ドカッ」と弦のはずれた音
export function playMiss(cause: MissCause) {
  const channel = openChannel({ space: "outdoor", reverb: 0.35 });
  if (!channel) return;
  if (cause === "pit") {
    tone(channel, { type: "sine", frequency: 1500, to: 260, duration: 0.75, volume: 0.13, vibrato: [7, 30] });
    sample(channel, "crash", { delay: 0.8, volume: 0.25, rate: 0.7 });
    return;
  }
  sample(channel, "crash", { volume: 0.6 });
  glide(channel, { from: 170, to: 60, duration: 0.2, volume: 0.3 });
  run(channel, ukulele, notes("E5 C5 Ab4 F4"), { step: 0.09, volume: 0.22, delay: 0.22 });
}
