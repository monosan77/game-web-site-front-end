// ひとふで書きの効果音。筆とバイオリン。線を引くと弓が動き、つながるほど旋律が伸びる。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("oneStroke", { paper: 1 });

// 弓で弾くバイオリン
const violin = (c: Channel, n: Note, duration = 0.13) => {
  tone(c, { ...n, type: "sawtooth", duration, attack: 0.045, release: 0.18, cutoff: 5, q: 1.2, vibrato: [6, 14] });
};
const ensemble = (c: Channel, n: Note, duration: number) => {
  tone(c, {
    ...n,
    type: "sawtooth",
    duration,
    attack: 0.16,
    release: 0.4,
    cutoff: 3.5,
    detune: [-9, 0, 8],
    vibrato: [5.3, 9],
  });
};

// 線を伸ばす音階（ハ短調の旋律）。埋まった割合に合わせて上がる
const SCALE = notes("G3 Ab3 Bb3 C4 D4 Eb4 F4 G4 Ab4 Bb4 C5 D5 Eb5 F5 G5 Ab5 B5 C6");

// 線を1マス伸ばした。progress は埋まった割合（0〜1）
export function playStep(progress: number) {
  const channel = openChannel({ space: "hall", reverb: 0.28 });
  if (!channel) return;
  violin(channel, { frequency: SCALE[Math.min(Math.floor(progress * SCALE.length), SCALE.length - 1)], volume: 0.12 });
}

// 線を1マス戻した。筆が紙をこする
export function playBack() {
  const channel = openChannel({ space: "hall", reverb: 0.1 });
  if (!channel) return;
  sample(channel, "paper", { volume: 0.75, rate: 2 });
}

// クリア。独奏から合奏へ広がる
export function playClear() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  run(channel, violin, notes("G5 Ab5 B5"), { step: 0.12, volume: 0.12 });
  violin(channel, { frequency: 1046.5, delay: 0.36, volume: 0.12 }, 0.8);
  for (const f of notes("C3 G3 E4 G4 C5")) ensemble(channel, { frequency: f, delay: 0.36, volume: 0.045 }, 0.8);
}

// 残り時間が少ないときの毎秒
export function playWarning() {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  countdown(channel);
}

// 時間切れ。弦がため息のように下がる
export function playTimeUp() {
  const channel = openChannel({ space: "hall", reverb: 0.45 });
  if (!channel) return;
  for (const f of notes("C4 Eb4 Ab4 C5")) ensemble(channel, { frequency: f, volume: 0.05 }, 0.4);
  for (const f of notes("C3 G3 C4 Eb4")) ensemble(channel, { frequency: f, delay: 0.55, volume: 0.06 }, 0.7);
}
