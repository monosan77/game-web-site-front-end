// ナンプレの効果音。静かな書斎。鉛筆の音と、弱く弾いたピアノ。長く考えるゲームなので控えめにする。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("numberPlace", { write: 2, memo: 1, erase: 1 });

// 弱く弾いたピアノ。倍音ほど早く消える
const piano = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 1.5],
    [1.002, 0.5, 1.2],
    [2.003, 0.35, 0.8],
    [3.01, 0.15, 0.45],
    [4.03, 0.07, 0.25],
  ]);
  tone(c, { ...n, frequency: 95, volume: n.volume * 0.25, type: "sine", duration: 0.01, release: 0.04 });
};

// 正しい数字を入れた。鉛筆で書く
export function playPlace() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "write", { volume: 0.13, rate: 0.8 });
  piano(channel, { frequency: 329.63, delay: 0.06, volume: 0.13 });
}

// メモを書いた・消した
export function playMemo() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "memo", { volume: 0.06, rate: 1.3 });
}

// 間違えた。消しゴムをかける
export function playMistake() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "erase", { volume: 0.5, rate: 1.8 });
  run(channel, piano, notes("E3 F3"), { step: 0, volume: 0.13 });
}

// 行・列・ブロックがそろった
export function playUnit() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  sample(channel, "write", { volume: 0.1, rate: 0.9 });
  run(channel, piano, notes("A4 E5 C#5"), { step: 0.11, volume: 0.14, delay: 0.05 });
}

// クリア。ピアノの短い終止
export function playClear() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, piano, notes("F#4 A4 D5 C#5"), { step: 0.16, volume: 0.16 });
  run(channel, piano, notes("D3 A3 F#4"), { step: 0, volume: 0.12 });
  run(channel, piano, notes("A2 E3 A3 C#4 E4 A4"), { step: 0.035, volume: 0.14, delay: 0.72 });
}
