// マインスイーパーの効果音。地雷原の発掘現場。土を掘る音、金属探知機の反応、旗、信号ラッパ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import { REVEAL_STAGGER_MAX_MS, REVEAL_STAGGER_MS } from "@/app/play/[slug]/_games/minesweeper/constants";

const sample = createSampler("minesweeper", { dig: 3, cloth: 1, stake: 1, trigger: 1, boom: 1, rubble: 1 });

// 信号ラッパ（ビューグル）。弁がなく、自然に出る音（ソ・ド・ミ・ソ）だけで吹く。まっすぐで明るい
const bugle = (c: Channel, n: Note, duration: number) =>
  tone(c, {
    ...n,
    type: "sawtooth",
    duration,
    attack: 0.025,
    release: 0.09,
    cutoff: 2.2,
    cutoffTo: 5,
    detune: [-3, 3],
  });

// 金属探知機の「ウィン」。周りの地雷が多いほど高く、震えが速い
const detector = (c: Channel, adjacent: number, delay: number) =>
  tone(c, {
    type: "triangle",
    frequency: 330 * 2 ** ((adjacent * 2) / 12),
    to: 370 * 2 ** ((adjacent * 2) / 12),
    delay,
    duration: 0.1,
    attack: 0.02,
    volume: 0.09,
    cutoff: 4,
    vibrato: [14 + adjacent * 4, 45],
  });

// 開けた「ザクッ」。depth は連鎖の段数で、広がる見た目に合わせて土が崩れていく。
// adjacent は開いた中でいちばん大きい数字（0なら探知機は反応しない）
export function playOpen(depth: number, adjacent: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "dig", { volume: 0.5, rate: 1.45 });
  strike(channel, { frequency: 165, volume: 0.06 }, [
    [1, 1, 0.07],
    [2.2, 0.4, 0.03],
  ]);
  if (depth <= 1) {
    if (adjacent > 0) detector(channel, adjacent, 0.05);
    return;
  }
  const seconds = Math.min(REVEAL_STAGGER_MAX_MS, depth * REVEAL_STAGGER_MS) / 1000;
  const crumbles = Math.max(1, Math.round(seconds / 0.07));
  for (let i = 1; i <= crumbles; i++) {
    sample(channel, "dig", { delay: i * 0.07, volume: 0.3 * (1 - (i / crumbles) * 0.6), rate: 1.3 + i * 0.09 });
  }
  sweep(channel, { filter: "bandpass", from: 500, to: 1500, duration: seconds + 0.1, volume: 0.14, attack: 0.05 });
}

// 旗を土に刺して、布が「パタッ」とはためく。抜くときは布だけ
export function playFlag(planted: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  if (!planted) {
    sample(channel, "cloth", { volume: 0.3, rate: 0.9 });
    glide(channel, { from: 260, to: 420, duration: 0.07, volume: 0.1 });
    return;
  }
  sample(channel, "stake", { volume: 0.35, rate: 1.2 });
  strike(channel, { frequency: 610, volume: 0.12 }, [
    [1, 1, 0.07],
    [2.76, 0.5, 0.04],
  ]);
  sample(channel, "cloth", { delay: 0.07, volume: 0.35, rate: 1.4 });
}

// 地雷を踏んだ。「カチッ」と一瞬の間があって爆発し、土と石が降ってくる
export function playExplode() {
  const channel = openChannel({ space: "outdoor", reverb: 0.5 });
  if (!channel) return;
  sample(channel, "trigger", { volume: 0.5, rate: 1.2 });
  const blast = 0.16;
  sample(channel, "boom", { delay: blast, volume: 0.6, rate: 0.6 });
  glide(channel, { from: 95, to: 32, duration: 0.55, volume: 0.42, delay: blast });
  sweep(channel, { filter: "lowpass", from: 3200, to: 90, duration: 0.6, volume: 0.35, delay: blast });
  for (let i = 0; i < 7; i++) {
    sample(channel, "rubble", {
      delay: blast + 0.3 + i * 0.09 + Math.random() * 0.05,
      volume: 0.24 - i * 0.028,
      rate: 1.3 + Math.random() * 0.7,
    });
  }
}

// ステージクリア。安全になった合図のラッパ「パッパラッパ、パーン」
export function playClear() {
  const channel = openChannel({ space: "outdoor", reverb: 0.5 });
  if (!channel) return;
  const call: [string, number, number][] = [
    ["G4", 0.25, 0.09],
    ["G4", 0.4, 0.05],
    ["C5", 0.5, 0.12],
    ["E5", 0.68, 0.05],
    ["C5", 0.78, 0.05],
    ["G5", 0.88, 0.5],
  ];
  for (const [name, delay, duration] of call) {
    bugle(channel, { frequency: notes(name)[0], delay, volume: 0.11 }, duration);
  }
}
