// タワー積みの効果音。高層ビルの建設現場。コンクリートと鉄骨の重みと、街の時計塔の鐘。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("towerStack", { concrete: 2, floor: 2, fall: 1 });

// 時計塔の鐘。教会の鐘に特有の、短3度の響きを持つ
const towerBell = (c: Channel, n: Note) => {
  strike(c, n, [
    [0.5, 0.5, 1.8],
    [1, 1, 1.3],
    [1.19, 0.6, 1],
    [1.5, 0.35, 0.7],
    [2, 0.6, 0.7],
    [2.74, 0.25, 0.3],
    [4.1, 0.15, 0.12],
  ]);
};

// 置いた「ズシン」。高く積むほど軽くなる
export function playPlace(floor: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  const up = Math.min(floor, 60) / 60;
  sample(channel, "concrete", { volume: 0.42, rate: 0.9 + up * 0.35 });
  sample(channel, "floor", { volume: 0.25 });
  glide(channel, { from: 130 + up * 60, to: 55 + up * 30, duration: 0.14, volume: 0.38 });
}

// PERFECT。鐘が鳴る。連続するほど音階が上がる
export function playPerfect(chain: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.35 });
  if (!channel) return;
  const scale = notes("Eb4 F4 G4 Bb4 C5 Eb5");
  sample(channel, "floor", { volume: 0.35, rate: 0.9 });
  towerBell(channel, { frequency: scale[Math.min(chain, scale.length) - 1], volume: 0.13 });
}

// 外して落ちる「ヒュー……ガシャン」と、ひとつだけ鳴る弔いの鐘
export function playMiss() {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 1800, to: 350, duration: 0.55, volume: 0.25, attack: 0.15, q: 3 });
  sample(channel, "fall", { delay: 0.5, volume: 0.5, rate: 0.7 });
  sample(channel, "concrete", { delay: 0.54, volume: 0.45, rate: 0.6 });
  towerBell(channel, { frequency: 155.56, delay: 0.95, volume: 0.22 });
}
