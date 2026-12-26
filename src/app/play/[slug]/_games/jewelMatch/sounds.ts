// ジュエルマッチの効果音。宝石箱。硬い結晶の響きと、ハープのグリッサンド。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pluck, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("jewelMatch", { crystal: 2, swap: 1, crack: 2 });

// 結晶が触れ合う響き。高い倍音が整数からずれて、きらきらと散る
const crystal = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 0.6, 0.5],
    [2.14, 0.6, 0.7],
    [3.47, 0.45, 0.45],
    [5.93, 0.25, 0.25],
  ]);
};
const harp = (c: Channel, n: Note) => pluck(c, { ...n, decay: 1.3, brightness: 0.22 });

// 消えるときの音階（ホ長調のリディア）。連鎖が続くほど高い音になる
const SCALE = notes("E5 F#5 G#5 A#5 B5 C#6 D#6 E6 F#6 G#6 B6");

// 入れ替えた。宝石がこすれる
export function playSwap() {
  const channel = openChannel({ space: "hall", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "swap", { volume: 0.16, rate: 1.3 });
  sample(channel, "swap", { delay: 0.06, volume: 0.1, rate: 1.6 });
}

// そろわずに戻った
export function playInvalid() {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "swap", { delay: 0.16, volume: 0.2, rate: 0.7 });
  sample(channel, "swap", { delay: 0.24, volume: 0.15, rate: 0.6 });
}

// 宝石が消えた「シャリン」。連鎖の数で高くなり、たくさん消えるほど粒が増える
export function playClear(chain: number, count: number) {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  const base = Math.min(chain - 1, SCALE.length - 1);
  sample(channel, "crystal", { volume: 0.26, rate: 1.4 + Math.min(chain, 10) * 0.03 });
  for (let i = 0; i < Math.min(count, 7); i++) {
    crystal(channel, {
      frequency: SCALE[Math.min(base + (i % 3) * 2, SCALE.length - 1)],
      delay: i * 0.028,
      volume: 0.13 / (1 + i * 0.35),
    });
  }
}

// 特殊な宝石ができた。結晶が育つ
export function playSpecialCreated() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  run(channel, crystal, notes("B5 E6 G#6 D#7"), { step: 0.04, volume: 0.06, delay: 0.05 });
  tone(channel, { type: "sine", frequency: 659.25, to: 1318.5, delay: 0.05, duration: 0.3, attack: 0.2, volume: 0.06 });
}

// ラインの効果「シャキーン」。光が横切る
export function playLine() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 1500, to: 11000, duration: 0.3, volume: 0.28, attack: 0.12, q: 2.5 });
  tone(channel, { type: "sine", frequency: 1975, to: 3950, duration: 0.22, volume: 0.06 });
  sample(channel, "crack", { delay: 0.12, volume: 0.2, rate: 1.5 });
}

// ボムの効果。大きな結晶が砕け散る
export function playBomb() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  glide(channel, { from: 130, to: 38, duration: 0.5, volume: 0.5 });
  sample(channel, "crack", { volume: 0.5, rate: 0.6 });
  for (let i = 0; i < 7; i++)
    sample(channel, "crystal", { delay: 0.08 + i * 0.05, volume: 0.2 / (1 + i * 0.3), rate: 0.8 + Math.random() });
}

// レインボーの効果。ハープの長いグリッサンド
export function playRainbow() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  run(channel, harp, notes("E4 F#4 G#4 A#4 B4 C#5 D#5 E5 F#5 G#5 A#5 B5 C#6 D#6 E6"), { step: 0.032, volume: 0.17 });
  run(channel, crystal, notes("E6 B6"), { step: 0.06, volume: 0.08, delay: 0.5 });
}

// フィーバーが始まった。ハープの和音と結晶のきらめき
export function playFever() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  run(channel, harp, notes("E3 B3 E4 G#4 B4 D#5 F#5 A#5"), { step: 0.028, volume: 0.22, delay: 0.1 });
  run(channel, crystal, notes("E6 G#6 B6 E7 B6 E7"), { step: 0.06, volume: 0.06, delay: 0.36 });
}

// 残り時間の警告（毎秒）
export function playWarning() {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}

// 時間切れ。宝石箱のふたが閉じるように、ハープが下りる
export function playTimeUp() {
  const channel = openChannel({ space: "hall", reverb: 0.5 });
  if (!channel) return;
  run(channel, harp, notes("B5 A#5 F#5 D#5 B4 G#4 E4"), { step: 0.07, volume: 0.2 });
  run(channel, harp, notes("E3 B3 G#4 E5"), { step: 0.02, volume: 0.2, delay: 0.58 });
}
