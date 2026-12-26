// ブロック崩しの効果音。ガラスのブロックが割れる音と、コンボで上がるマリンバ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, marimba, strike, sweep, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("breakout", { glass: 3, shatter: 2, metal: 2, paddle: 2, boom: 2 });

// ブロックを壊したときの音階（ドレミソラの繰り返し）。コンボが続くほど高くなる
const SCALE = notes("C5 D5 E5 G5 A5 C6 D6 E6 G6 A6 C7");

// 割れたガラスが鳴り合う、澄んだ響き
const chime = (c: Channel, n: Note) => {
  strike(c, n, [
    [1, 1, 0.9],
    [1.003, 0.5, 0.8],
    [2.76, 0.3, 0.35],
    [5.4, 0.12, 0.13],
  ]);
};

// 発射の「シュッ」
export function playLaunch() {
  const channel = openChannel({ space: "hall", reverb: 0.25 });
  if (!channel) return;
  sweep(channel, { filter: "bandpass", from: 500, to: 3200, duration: 0.24, volume: 0.35, attack: 0.05, q: 1.5 });
  glide(channel, { from: 260, to: 620, duration: 0.14, volume: 0.12 });
  sample(channel, "paddle", { volume: 0.3, rate: 1.3 });
}

// パドルで打ち返した「ポン」。pan は左右の位置（-1〜1）
export function playPaddle(pan: number) {
  const channel = openChannel({ space: "hall", reverb: 0.12, pan });
  if (!channel) return;
  marimba(channel, { frequency: 261.63, volume: 0.22 });
  sample(channel, "paddle", { volume: 0.28 });
}

// ブロックを壊した「パリン」。combo は今のコンボ数（1始まり）、pan は左右の位置（-1〜1）
export function playBreak(combo: number, pan: number) {
  const channel = openChannel({ space: "hall", reverb: 0.28, pan });
  if (!channel) return;
  const step = Math.min(Math.max(combo - 1, 0), SCALE.length - 1);
  sample(channel, "glass", { volume: 0.32, rate: 1 + step * 0.025 });
  marimba(channel, { frequency: SCALE[step], volume: 0.24 });
  // コンボが続くと、きらめきが加わる
  if (combo >= 4) chime(channel, { frequency: SCALE[step] * 2, delay: 0.03, volume: 0.05 });
}

// 硬いブロックにひびが入った「ガキン」
export function playHardHit(pan: number) {
  const channel = openChannel({ space: "hall", reverb: 0.22, pan });
  if (!channel) return;
  sample(channel, "metal", { volume: 0.45 });
  glide(channel, { from: 220, to: 130, duration: 0.1, volume: 0.25 });
}

// 爆弾の「ドーン」。打撃 → とどろき → ガラスの破片の順に重ねる
export function playExplosion() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "boom", { volume: 0.55, rate: 0.8 });
  glide(channel, { from: 150, to: 42, duration: 0.45, volume: 0.45 });
  sweep(channel, { filter: "lowpass", from: 3500, to: 140, duration: 0.8, volume: 0.35 });
  sample(channel, "shatter", { delay: 0.07, volume: 0.25, rate: 0.85 });
}

// アイテムを取った「キラリン」
export function playItem() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  run(channel, chime, notes("G5 C6 E6 G6"), { step: 0.055, volume: 0.11 });
}

// ボールを落とした音。落ちていく「ヒュー」と、沈む木の音
export function playLifeLost() {
  const channel = openChannel({ space: "hall", reverb: 0.3 });
  if (!channel) return;
  glide(channel, { from: 520, to: 130, duration: 0.45, volume: 0.16 });
  run(channel, marimba, notes("G4 Eb4 C4"), { step: 0.12, volume: 0.28, delay: 0.08 });
  sample(channel, "boom", { delay: 0.32, volume: 0.3, rate: 0.75 });
}

// ステージクリア。残りのガラスが一気に砕け、マリンバの両手打ちで締める
export function playStageClear() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  sample(channel, "shatter", { volume: 0.3 });
  sample(channel, "shatter", { delay: 0.12, volume: 0.2, rate: 1.2 });
  run(channel, marimba, notes("C5 G4 E5 C5 G5 E5 C6"), { step: 0.075, volume: 0.24 });
  run(channel, marimba, notes("C4 E4 G4 C5 E6"), { step: 0, volume: 0.18, delay: 0.6 });
  run(channel, chime, notes("G6 C7"), { step: 0.08, volume: 0.06, delay: 0.62 });
}

// ライフがなくなったときの音。マリンバのトレモロが消えていく
export function playGameOver() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  run(channel, marimba, notes("G4 F4 Eb4"), { step: 0.2, volume: 0.28, delay: 0.45 });
  for (let i = 0; i < 9; i++) {
    marimba(channel, { frequency: i % 2 ? 130.81 : 196, delay: 1.08 + i * 0.075, volume: 0.22 * (1 - i / 11) });
  }
}
