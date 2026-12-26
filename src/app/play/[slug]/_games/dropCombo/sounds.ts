// ドロップコンボの効果音。南国のスチールパン。コンボが続くとカーニバルの太鼓が加わる。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import { comboTier } from "@/app/play/[slug]/_games/dropCombo/logic";

const sample = createSampler("dropCombo", { swap: 1, drum: 1 });

// スチールパン。たたいた直後に倍音がふくらむ、明るい金属の音
const steelpan = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 0.9, 0.5],
    [2, 0.75, 0.4],
    [3.01, 0.3, 0.2],
    [4.03, 0.2, 0.12],
  ]);
  tone(c, {
    ...n,
    frequency: n.frequency * 2,
    volume: n.volume * 0.2,
    type: "sine",
    duration: 0.1,
    attack: 0.05,
    vibrato: [9, 20],
  });
};

// コンボの音の高さ（変ロ長調を1コンボごとに上がる）
const SCALE = notes("Bb4 C5 D5 Eb5 F5 G5 A5 Bb5 C6 D6 Eb6 F6");

// ドロップをつかんだ
export function playPick() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  steelpan(channel, { frequency: 466.16, volume: 0.08 });
}

// ドロップが入れ替わった。続けて何度も鳴るので小さくする
export function playSwap() {
  const channel = openChannel({ space: "outdoor", reverb: 0.08 });
  if (!channel) return;
  sample(channel, "swap", { volume: 0.09, rate: 0.9 });
}

// かたまりが1つ消えた。combo は何コンボ目か。形のボーナスがあれば和音を重ねる
export function playCombo(combo: number, shaped: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.35 });
  if (!channel) return;
  const f = SCALE[Math.min(SCALE.length - 1, combo - 1)];
  steelpan(channel, { frequency: f, volume: 0.22 });
  if (shaped) run(channel, steelpan, [f * 1.25, f * 1.5, f * 2], { step: 0.055, volume: 0.12, delay: 0.06 });
  // コンボが増えてきたら、太鼓とシェーカーを足して盛り上げる
  const tier = comboTier(combo);
  if (tier >= 2) {
    sample(channel, "drum", { volume: 0.12 + tier * 0.06 });
    glide(channel, { from: 190, to: 95, duration: 0.16, volume: 0.12 + tier * 0.06 });
    for (let i = 0; i < 3; i++) {
      sweep(channel, {
        filter: "highpass",
        from: 6000,
        to: 7000,
        duration: 0.04,
        volume: 0.03 * tier,
        delay: i * 0.075,
      });
    }
  }
}

// 操作の時間が残りわずか
export function playTick() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}

// 時間切れ。カリプソの締めのフレーズ
export function playEnd() {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  [
    ["F5", 0],
    ["D5", 0.12],
    ["Bb4", 0.36],
    ["C5", 0.48],
    ["D5", 0.6],
    ["Bb4", 0.84],
  ].forEach(([name, delay]) => {
    steelpan(channel, { frequency: notes(String(name))[0], delay: Number(delay), volume: 0.2 });
  });
  run(channel, steelpan, notes("Bb3 D4 F4"), { step: 0, volume: 0.14, delay: 0.84 });
}
