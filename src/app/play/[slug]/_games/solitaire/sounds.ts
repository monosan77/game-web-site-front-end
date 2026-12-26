// ソリティアの効果音。本物のトランプの音と、酒場のアップライトピアノ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, refuse, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("solitaire", { place: 2, draw: 3, flip: 1, shuffle: 1, recycle: 1, undo: 1 });

// 酒場のアップライトピアノ。2本の弦の調律がわずかにずれている
const saloon = (c: Channel, n: Note) => {
  for (const drift of [0.996, 1.004]) {
    strike(c, { ...n, frequency: n.frequency * drift, volume: n.volume * 0.6 }, [
      [1, 1, 0.8],
      [2, 0.6, 0.5],
      [3, 0.4, 0.3],
      [4.02, 0.25, 0.2],
      [6.05, 0.15, 0.08],
    ]);
  }
};

// 組札の音階（A から K まで、ラグタイムらしい半音を交えて上がる）
const SCALE = notes("C4 D4 D#4 E4 G4 A4 C5 D5 D#5 E5 G5 A5 C6");

// 山札をめくる
export function playDraw() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "draw", { volume: 0.4 });
}

// めくった札を山札に戻す（束をそろえる）
export function playRecycle() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "recycle", { volume: 0.35, rate: 1.3 });
}

// 場札に置いた
export function playPlace() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "place", { volume: 0.45 });
}

// 組札に置いた。数字が大きいほど高い音
export function playFoundation(rank: number) {
  const channel = openChannel({ space: "room", reverb: 0.22 });
  if (!channel) return;
  sample(channel, "place", { volume: 0.35 });
  saloon(channel, { frequency: SCALE[Math.min(rank, SCALE.length) - 1], delay: 0.03, volume: 0.15 });
}

// 裏のカードが表になった
export function playFlip() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "flip", { delay: 0.05, volume: 0.3, rate: 1.2 });
}

// 置けない場所で離した・動かす先がない
export function playMiss() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  refuse(channel, 0.7);
}

// 1手戻す
export function playUndo() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "undo", { volume: 0.3, rate: 1.4 });
}

// 配りをクリアした。ラグタイムの短い締めと、次の配りのシャッフル
export function playClear() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  const melody: [string, number][] = [
    ["E5", 0],
    ["C5", 0.1],
    ["D#5", 0.2],
    ["E5", 0.3],
    ["G5", 0.5],
    ["A5", 0.6],
    ["C6", 0.8],
  ];
  for (const [name, delay] of melody) saloon(channel, { frequency: notes(name)[0], delay, volume: 0.16 });
  run(channel, saloon, notes("C3 G3 G2 C3"), { step: 0.2, volume: 0.17 });
  run(channel, saloon, notes("C4 E4 G4 C5"), { step: 0, volume: 0.1, delay: 0.8 });
  sample(channel, "shuffle", { delay: 1, volume: 0.22, rate: 1.4 });
}

// 残り時間の警告（毎秒）
export function playWarning() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}

// 時間切れ・終了。酒場の閉店
export function playGameOver() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, saloon, notes("G4 F#4 F4 E4"), { step: 0.2, volume: 0.17 });
  run(channel, saloon, notes("C3 G3 Bb3 E4"), { step: 0.03, volume: 0.15, delay: 0.85 });
}
