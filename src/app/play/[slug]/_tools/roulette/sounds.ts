// ルーレットの効果音。抽選会の舞台。針がピンをはじく音と、金管のファンファーレ・シンバル。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { brass, strike, sweep } from "@/app/play/[slug]/_sound/instruments";
import { openChannel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("roulette", { peg: 2 });

// 項目の境目を通ったときの「カチッ」
export function playTick() {
  const channel = openChannel({ space: "hall", reverb: 0.08 });
  if (!channel) return;
  sample(channel, "peg", { volume: 0.2 });
  strike(channel, { frequency: 1320, volume: 0.14 }, [
    [1, 1, 0.03],
    [2.8, 0.5, 0.015],
  ]);
}

// 当たったときのファンファーレ「パッパカパーン！」（ソ・ソ・ソ → ド・ミ・ソの和音とシンバル）
export function playFanfare() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  brass(channel, { frequency: 392, duration: 0.1, volume: 0.24 });
  brass(channel, { frequency: 392, delay: 0.16, duration: 0.05, volume: 0.22 });
  brass(channel, { frequency: 392, delay: 0.24, duration: 0.05, volume: 0.22 });
  // 最後は和音で長く伸ばす
  for (const f of notes("C4 C5 E5 G5")) brass(channel, { frequency: f, delay: 0.33, duration: 0.8, volume: 0.13 });
  sweep(channel, { filter: "highpass", from: 4000, to: 6500, duration: 1.4, volume: 0.13, delay: 0.33 });
}
