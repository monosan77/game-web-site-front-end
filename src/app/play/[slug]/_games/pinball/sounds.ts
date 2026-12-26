// ピンボールの効果音。1970年代の本物の台。電磁石の打撃と、3本の鉄琴チャイム、木箱をたたくノッカー。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("pinball", { flip: 1, tin: 2, target: 1, spin: 1, hole: 1, knock: 1, coil: 1 });

// 台の中のチャイム。3本の鉄の板を電磁石が打つ
const CHIMES = notes("Eb6 C6 Ab5");
const chime = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 0.75],
    [2.71, 0.5, 0.3],
    [5.15, 0.25, 0.12],
  ]);
  strike(c, { ...n, frequency: 420, volume: n.volume * 0.7 }, [[1, 1, 0.02]]);
};
// 3本のチャイムを、機械が得点を数えるように鳴らす
const tally = (channel: Channel, order: number[], step: number, volume: number, delay = 0) => {
  run(
    channel,
    chime,
    order.map((i) => CHIMES[i]),
    { step, volume, delay },
  );
};

// フリッパーの「バタンッ」
export function playFlip() {
  const channel = openChannel({ space: "room", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "flip", { volume: 0.22, rate: 1.9 });
  glide(channel, { from: 180, to: 75, duration: 0.05, volume: 0.2 });
}

// バンパー。電磁石が玉をはじき、チャイムが鳴る
export function playBumper(index: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "tin", { volume: 0.35 });
  glide(channel, { from: 260, to: 90, duration: 0.06, volume: 0.22 });
  chime(channel, { frequency: CHIMES[index % 3], volume: 0.12 });
}

// スリングショット（ゴムではじく）
export function playSling() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "coil", { volume: 0.12, rate: 0.8 });
  glide(channel, { from: 340, to: 130, duration: 0.06, volume: 0.25 });
}

// 的が倒れた「カシャン」。全部倒すと、戻る音と得点のチャイム
export function playTarget(allDown: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "target", { volume: 0.4 });
  if (!allDown) {
    chime(channel, { frequency: CHIMES[2], volume: 0.09 });
    return;
  }
  sample(channel, "flip", { delay: 0.12, volume: 0.25, rate: 1.3 });
  tally(channel, [2, 1, 0, 2, 1, 0], 0.075, 0.12, 0.05);
}

// レーンを通った
export function playLane() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "coil", { volume: 0.06, rate: 1.6 });
  chime(channel, { frequency: CHIMES[1], volume: 0.1 });
}

// 倍率が上がった
export function playMultiplier() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  tally(channel, [2, 1, 0, 1, 0], 0.09, 0.13);
}

// 発射。ばねを引いて放し、玉がレールを走る
export function playLaunch(power: number) {
  const channel = openChannel({ space: "room", reverb: 0.18 });
  if (!channel) return;
  sample(channel, "coil", { volume: 0.15 + power * 0.15, rate: 0.6 });
  tone(channel, {
    type: "triangle",
    frequency: 120,
    to: 190,
    duration: 0.14,
    volume: 0.12 + power * 0.1,
    cutoff: 6,
    vibrato: [34, 180],
  });
  sweep(channel, {
    filter: "bandpass",
    from: 350,
    to: 900 + power * 900,
    duration: 0.6,
    volume: 0.25,
    attack: 0.1,
    q: 4,
    delay: 0.05,
  });
}

// ボールセーブ
export function playSave() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  tally(channel, [2, 0], 0.13, 0.14);
}

// 玉を落とした。アウトレーンを転がり、台の下に消える
export function playDrain() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 900, to: 220, duration: 0.55, volume: 0.3, attack: 0.08, q: 4 });
  sample(channel, "hole", { delay: 0.5, volume: 0.35, rate: 0.7 });
  tally(channel, [1, 2, 2], 0.2, 0.09, 0.6);
}

// スピナーが回る。続けて鳴るので小さくする
export function playSpinner() {
  const channel = openChannel({ space: "room", reverb: 0.06 });
  if (!channel) return;
  sample(channel, "spin", { volume: 0.07, rate: 1.5 });
}

// 穴に入った
export function playHole() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "hole", { volume: 0.4, rate: 0.9 });
  sample(channel, "coil", { delay: 0.16, volume: 0.13 });
}

// 穴から打ち出された
export function playEject() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "coil", { volume: 0.25, rate: 0.7 });
  glide(channel, { from: 130, to: 420, duration: 0.09, volume: 0.3 });
}

// マルチボール。ベルが鳴り続け、ノッカーが2度たたく
export function playMultiball() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  for (let i = 0; i < 18; i++) chime(channel, { frequency: 1975, delay: i * 0.05, volume: 0.055 });
  sample(channel, "knock", { delay: 0.1, volume: 0.6 });
  sample(channel, "knock", { delay: 0.45, volume: 0.6 });
}

// ジャックポット。ノッカーの「コンッ！」と、数え上げるチャイム
export function playJackpot() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "knock", { volume: 0.75, rate: 1.1 });
  strike(channel, { frequency: 240, volume: 0.3 }, [
    [1, 1, 0.08],
    [2.4, 0.5, 0.04],
  ]);
  tally(channel, [0, 1, 2, 0, 1, 2, 0, 0], 0.06, 0.12, 0.08);
}

// アイテムが出た
export function playItemSpawn() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  sample(channel, "coil", { volume: 0.1, rate: 1.3 });
  tally(channel, [1, 0], 0.08, 0.06, 0.03);
}

// 何回も当てるアイテムに当たった
export function playItemHit() {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  sample(channel, "tin", { volume: 0.45, rate: 0.7 });
}

// アイテムを取った
export function playItemGet() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  tally(channel, [2, 1, 0], 0.055, 0.13);
}
