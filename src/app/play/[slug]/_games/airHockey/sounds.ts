// エアホッケーの効果音。ゲームセンターの台。硬いパックの音と、試合会場のブザー・オルガン。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import { PUCK_MAX_SPEED } from "@/app/play/[slug]/_games/airHockey/constants";

const sample = createSampler("airHockey", { puck: 3, rail: 2 });

// 試合会場のオルガン。倍音を重ねた伸びる音
const organ = (c: Channel, n: Note) => {
  for (const [ratio, level] of [
    [1, 1],
    [2, 0.6],
    [3, 0.35],
    [4, 0.2],
  ]) {
    tone(c, {
      ...n,
      frequency: n.frequency * ratio,
      volume: n.volume * level,
      type: "sine",
      duration: 0.13,
      vibrato: [6.5, 12],
    });
  }
};

// マレットで打った「カコッ」。強く打つほど高く大きい
export function playHit(speed: number) {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  const power = Math.min(1, speed / PUCK_MAX_SPEED);
  sample(channel, "puck", { volume: 0.25 + power * 0.35, rate: 1.1 + power * 0.5 });
  strike(channel, { frequency: 520 + power * 380, volume: 0.1 + power * 0.14 }, [
    [1, 1, 0.06],
    [2.3, 0.6, 0.03],
    [4.1, 0.3, 0.015],
  ]);
}

// 壁に当たった「カンッ」。台のふちの金属が短く鳴る
export function playWall(speed: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  const power = Math.min(1, speed / PUCK_MAX_SPEED);
  sample(channel, "rail", { volume: 0.15 + power * 0.3, rate: 1.5 });
  strike(channel, { frequency: 1420 + power * 200, volume: 0.05 + power * 0.08 }, [
    [1, 1, 0.16],
    [1.52, 0.7, 0.12],
    [2.74, 0.4, 0.06],
  ]);
}

// ゴール。決めたら会場のブザー、決められたら沈む低いブザー
export function playGoal(byPlayer: boolean) {
  const channel = openChannel({ space: "room", reverb: 0.5 });
  if (!channel) return;
  const pitch = byPlayer ? 233.08 : 116.54;
  for (const ratio of [1, 1.26, 1.5]) {
    tone(channel, {
      type: "sawtooth",
      frequency: pitch * ratio,
      to: byPlayer ? undefined : pitch * ratio * 0.85,
      duration: 0.42,
      volume: 0.1,
      cutoff: byPlayer ? 7 : 4,
      detune: [-8, 8],
    });
  }
}

// 勝ったとき。会場のオルガンの「チャージ！」
export function playWin() {
  const channel = openChannel({ space: "room", reverb: 0.45 });
  if (!channel) return;
  run(channel, organ, notes("G4 C5 E5"), { step: 0.13, volume: 0.11, delay: 0.5 });
  run(channel, organ, notes("G5"), { step: 0, volume: 0.13, delay: 0.95 });
  run(channel, organ, notes("E5"), { step: 0, volume: 0.12, delay: 1.13 });
  for (const f of notes("C4 E4 G4 C5 G5")) {
    tone(channel, { type: "triangle", frequency: f, delay: 1.3, duration: 0.65, volume: 0.09, vibrato: [6.5, 14] });
  }
}

// 負けたとき。オルガンが力なく下がる
export function playLose() {
  const channel = openChannel({ space: "room", reverb: 0.45 });
  if (!channel) return;
  for (const [i, f] of notes("E4 Eb4 D4").entries()) {
    tone(channel, {
      type: "triangle",
      frequency: f,
      delay: 0.5 + i * 0.26,
      duration: 0.2,
      volume: 0.17,
      vibrato: [5, 18],
    });
  }
  tone(channel, {
    type: "triangle",
    frequency: 277.18,
    to: 185,
    delay: 1.28,
    duration: 0.7,
    volume: 0.18,
    vibrato: [5, 30],
  });
}
