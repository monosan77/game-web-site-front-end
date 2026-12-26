// はさみ将棋の効果音。祭りのような勢いのある将棋。木の駒、拍子木、太鼓、三味線。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, pluck, strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("hasamiShogi", { piece: 3, board: 1, lift: 1 });

// 三味線。ばちが皮を打つ音と、鋭い弦
const shamisen = (c: Channel, n: Note) => {
  pluck(c, { ...n, decay: 0.45, brightness: 1, bend: 1.02 });
  strike(c, { ...n, frequency: 310, volume: n.volume * 0.5 }, [
    [1, 1, 0.05],
    [1.7, 0.5, 0.03],
  ]);
};
// 大太鼓。皮の低い響き
const taiko = (c: Channel, n: Note) => {
  glide(c, { from: n.frequency * 1.6, to: n.frequency, duration: 0.3, volume: n.volume, delay: n.delay });
  strike(c, n, [
    [1.59, 0.35, 0.2],
    [2.3, 0.2, 0.1],
    [6, 0.12, 0.02],
  ]);
};
// 拍子木の「チョン」
const hyoshigi = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.09],
    [1.47, 0.6, 0.06],
    [2.9, 0.4, 0.03],
  ]);

// 駒を置いた「パチン」。碁石より低く、厚い木の盤が響く
export function playPlace() {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  sample(channel, "piece", { volume: 0.4, rate: 1.1 });
  sample(channel, "board", { volume: 0.4, rate: 0.85 });
  strike(channel, { frequency: 430, volume: 0.2 }, [
    [1, 1, 0.09],
    [2.4, 0.6, 0.04],
    [5.1, 0.3, 0.015],
  ]);
}

// 駒を持ち上げた
export function playPick() {
  const channel = openChannel({ space: "room", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "lift", { volume: 0.4, rate: 1.5 });
}

// 取った（取られた）。はさんだ勢いの拍子木と、三味線の合いの手
export function playCapture(mine: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, hyoshigi, [1480, 1480], { step: 0.09, volume: 0.13, delay: 0.08 });
  run(channel, shamisen, notes(mine ? "E4 A4 B4" : "B3 A3 E3"), { step: 0.08, volume: 0.24, delay: 0.17 });
}

// 勝ち。太鼓の連打と三味線
export function playWin() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  [0, 0.16, 0.24, 0.32, 0.64].forEach((delay) => taiko(channel, { frequency: 72, delay: 0.2 + delay, volume: 0.4 }));
  run(channel, shamisen, notes("E4 A4 B4 D5 E5"), { step: 0.08, volume: 0.22, delay: 0.2 });
  run(channel, shamisen, notes("A3 E4 A4"), { step: 0.015, volume: 0.22, delay: 0.84 });
}

// 負け。だんだん間のつまる拍子木（幕引き）と、太鼓ひとつ
export function playLose() {
  const channel = openChannel({ space: "room", reverb: 0.4 });
  if (!channel) return;
  [0, 0.34, 0.6, 0.78, 0.9, 0.98].forEach((delay, i) =>
    hyoshigi(channel, { frequency: 1180, delay: 0.2 + delay, volume: 0.16 - i * 0.015 }),
  );
  taiko(channel, { frequency: 62, delay: 1.35, volume: 0.45 });
}
