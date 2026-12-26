// スパッと斬りの効果音。居合斬り。刀が風を切り、野菜がみずみずしく切れる。和太鼓と尺八。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("spattoGiri", { slash: 2, chop: 1, draw: 1, drop: 1, boom: 1 });

// 尺八。強い息から、揺れる音へ
const shakuhachi = (c: Channel, n: Note, duration = 0.25) => {
  const f = n.frequency;
  tone(c, { ...n, type: "triangle", duration, attack: 0.04, release: 0.15, cutoff: 3, vibrato: [5, 35] });
  sweep(c, {
    filter: "bandpass",
    from: f * 3,
    to: f * 2,
    duration: 0.2,
    volume: n.volume * 1.4,
    q: 2.5,
    delay: n.delay,
  });
};
const drum = (c: Channel, n: Note) => {
  glide(c, { from: n.frequency * 2, to: n.frequency, duration: 0.22, volume: n.volume, delay: n.delay });
};

// 切った「シャッ、サクッ」。続けて切るほど少しずつ高い音
export function playCut(combo: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  const up = 1 + Math.min(combo - 1, 8) * 0.05;
  sample(channel, "slash", { volume: 0.26, rate: 1.3 * up });
  sample(channel, "chop", { delay: 0.04, volume: 0.3, rate: 1.2 * up });
  // 切り口から水がはねる
  sweep(channel, { filter: "bandpass", from: 1600 * up, to: 700, duration: 0.09, volume: 0.16, delay: 0.06, q: 1.5 });
}

// 連斬りのボーナス。続けた数だけ太鼓が鳴り、尺八が決める
export function playCombo(count: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.35 });
  if (!channel) return;
  const beats = Math.min(count - 1, 4);
  run(
    channel,
    drum,
    Array.from({ length: beats }, (_, i) => 150 + i * 35),
    { step: 0.065, volume: 0.32 },
  );
  shakuhachi(channel, { frequency: 587.33 * 2 ** (Math.min(count - 3, 4) / 6), delay: beats * 0.065, volume: 0.13 });
}

// 落とした「ドサッ」
export function playDrop() {
  const channel = openChannel({ space: "outdoor", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "drop", { volume: 0.65, rate: 0.9 });
  shakuhachi(channel, { frequency: 220, delay: 0.08, volume: 0.12 }, 0.18);
}

// 爆弾。花火のように「ドォン、パラパラ」
export function playBomb() {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  sample(channel, "boom", { volume: 0.7, rate: 0.55 });
  glide(channel, { from: 120, to: 36, duration: 0.6, volume: 0.4 });
  sweep(channel, { filter: "lowpass", from: 2200, to: 120, duration: 0.7, volume: 0.35 });
  for (let i = 0; i < 14; i++) {
    sweep(channel, {
      filter: "highpass",
      from: 3500,
      to: 5000,
      duration: 0.03,
      volume: 0.1 * Math.random(),
      delay: 0.3 + Math.random() * 0.6,
    });
  }
}

// 終わり。刀を納め、太鼓が2つ
export function playOver() {
  const channel = openChannel({ space: "outdoor", reverb: 0.35 });
  if (!channel) return;
  sample(channel, "draw", { delay: 0.35, volume: 0.8, rate: 0.8 });
  run(channel, drum, [82, 82], { step: 0.3, volume: 0.45, delay: 0.75 });
  tone(channel, {
    type: "triangle",
    frequency: 293.66,
    to: 277,
    delay: 0.75,
    duration: 0.7,
    attack: 0.08,
    volume: 0.1,
    cutoff: 3,
    vibrato: [4.5, 40],
  });
}
