// 五目並べの効果音。静かな和室の碁盤。碁石の音と、琴。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("gomoku", { stone: 2, board: 1, bowl: 1, touch: 1 });

// 琴。はじいた瞬間に少し高く、すっと落ち着く
const koto = (c: Channel, n: Note) => pluck(c, { ...n, decay: 1.6, brightness: 0.6, bend: 1.012 });

// 石を置く「パチッ」。白（CPU・後手）は少し低い音
export function playPlace(white: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  const rate = white ? 0.88 : 1.05;
  sample(channel, "stone", { volume: 0.42, rate: rate * 1.1 });
  sample(channel, "board", { volume: 0.3, rate });
  strike(channel, { frequency: 1250 * rate, volume: 0.12 }, [
    [1, 1, 0.03],
    [2.2, 0.6, 0.015],
  ]);
}

// タッチで仮に置いたとき。指先が触れる
export function playPreview() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "touch", { volume: 0.12 });
}

// 勝った。都節の音階を駆け上がり、低い弦で締める
export function playWin() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, koto, notes("D4 Eb4 G4 A4 Bb4 D5 Eb5 G5 A5"), { step: 0.055, volume: 0.24, delay: 0.25 });
  run(channel, koto, notes("D3 A3 D4 D5"), { step: 0.03, volume: 0.24, delay: 0.95 });
}

// 引き分け。同じ弦を2度、静かに
export function playDraw() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  run(channel, koto, notes("A4 A4"), { step: 0.4, volume: 0.24, delay: 0.15 });
  koto(channel, { frequency: 220, delay: 0.55, volume: 0.18 });
}

// 負け。石を碁笥に戻す音と、沈む琴
export function playLose() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "bowl", { delay: 0.15, volume: 0.16 });
  [0, 0.3, 0.75].forEach((delay, i) =>
    koto(channel, { frequency: notes("Bb4 A4 Eb4")[i], delay: 0.35 + delay, volume: 0.26 }),
  );
  koto(channel, { frequency: 146.83, delay: 1.1, volume: 0.26 });
}
