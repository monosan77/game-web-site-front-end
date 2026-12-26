// ビリヤードの効果音。夜のジャズバー。玉と台の音に、ビブラフォンとウッドベースを合わせる。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("billiards", { ball: 2, cushion: 2, cue: 1, pocket: 1, rattle: 1 });

// ビブラフォン。やわらかい金属の板がゆっくり揺れながら長く響く
const vibes = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 1.6],
    [1.004, 0.6, 1.5],
    [4, 0.18, 0.5],
    [10.2, 0.04, 0.1],
  ]);
};
const bass = (c: Channel, n: Note) => pluck(c, { ...n, decay: 0.7, brightness: 0.12, bend: 1.02 });

const strength = (impact: number) => Math.min(1, 0.12 + impact / 1500);

// キューで突いた「コツッ」
export function playShot(power: number) {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "cue", { volume: 0.25 + power * 0.3, rate: 0.7 });
  strike(channel, { frequency: 640, volume: 0.1 + power * 0.14 }, [
    [1, 1, 0.05],
    [2.6, 0.4, 0.02],
  ]);
}

// 玉どうしが当たった「カチッ」
export function playClack(impact: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  const power = strength(impact);
  sample(channel, "ball", { volume: power * 0.5, rate: 1.05 });
  strike(channel, { frequency: 2350, volume: power * 0.12 }, [
    [1, 1, 0.035],
    [1.71, 0.6, 0.02],
  ]);
}

// クッションに当たった「トン」
export function playCushion(impact: number) {
  const channel = openChannel({ space: "room", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "cushion", { volume: strength(impact) * 0.5, rate: 1.4 });
}

// ポケットに落ちた「ゴトン、ゴロゴロ」
export function playPocket() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "pocket", { volume: 0.4 });
  sample(channel, "rattle", { delay: 0.13, volume: 0.22, rate: 0.75 });
}

// 落として点が入った。倍率が上がるほど和音が高く、おしゃれになる
export function playScore(multiplier: number) {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  const up = 2 ** ((multiplier - 1) / 6);
  run(
    channel,
    vibes,
    notes("Eb4 G4 Bb4 D5").map((f) => f * up),
    { step: 0.045, volume: 0.11, delay: 0.1 },
  );
}

// ミス（ファウル）。ベースがずり落ちる
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  run(channel, bass, notes("Bb2 A2 Ab2"), { step: 0.13, volume: 0.4 });
}

// ラッククリア。ツー・ファイブ・ワンの短いフレーズ
export function playRack() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, bass, notes("F2 Bb2 Eb2"), { step: 0.3, volume: 0.4 });
  run(channel, vibes, notes("C5 Ab4 F4 D5 Ab4 F4"), { step: 0.1, volume: 0.1 });
  run(channel, vibes, notes("G4 Bb4 D5 F5"), { step: 0.03, volume: 0.12, delay: 0.62 });
}
