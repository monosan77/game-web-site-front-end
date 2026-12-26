// 計算ラッシュの効果音。クイズ番組のスタジオ。早押し・正解・不正解のおなじみの音。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { fm, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { countdown, notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";

const sample = createSampler("keisanRush", { key: 1 });

// 正解のチャイム。スタジオの電子音
const chime = (c: Channel, n: Note) => fm(c, { ...n, ratio: 3.5, index: 0.7, decay: 0.75 });

// キーを押した「カチッ」
export function playKey() {
  const channel = openChannel({ space: "room", reverb: 0.06 });
  if (!channel) return;
  sample(channel, "key", { volume: 0.12, rate: 1.5 });
}

// 正解の「ピンポーン」。連続正解が続くほど高く、5問ごとに「ピンポンピンポン」になる
export function playCorrect(combo: number) {
  const channel = openChannel({ space: "room", reverb: 0.25 });
  if (!channel) return;
  const up = 2 ** (Math.min(combo, 12) / 24);
  const pair = notes("E5 C5").map((f) => f * up);
  const lucky = combo > 0 && combo % 5 === 0;
  run(channel, chime, lucky ? [...pair, ...pair] : pair, { step: lucky ? 0.1 : 0.14, volume: 0.2 });
}

// まちがいの「ブブー」
export function playWrong() {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  for (const [delay, duration] of [
    [0, 0.09],
    [0.14, 0.26],
  ]) {
    tone(channel, {
      type: "square",
      frequency: 155.56,
      delay,
      duration,
      volume: 0.09,
      cutoff: 6,
      detune: [-9, 9],
      release: 0.03,
    });
  }
}

// レベルが上がった。番組のジングル
export function playLevelUp() {
  const channel = openChannel({ space: "room", reverb: 0.3 });
  if (!channel) return;
  run(channel, chime, notes("G5 G5 A5 B5"), { step: 0.09, volume: 0.13, delay: 0.14 });
  for (const f of notes("C4 E4 G4 C5")) {
    tone(channel, {
      type: "sawtooth",
      frequency: f,
      delay: 0.5,
      duration: 0.22,
      volume: 0.06,
      cutoff: 5,
      cutoffTo: 2,
      detune: [-7, 7],
    });
  }
  chime(channel, { frequency: 1046.5, delay: 0.5, volume: 0.15 });
}

// カウントと、残りわずか
export function playTick(high = false) {
  const channel = openChannel({ space: "room", reverb: 0.15 });
  if (!channel) return;
  countdown(channel, high);
}

// タイムアップ。終了のブザーと、番組の締め
export function playTimeUp() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  for (const f of [220, 277.18]) {
    tone(channel, {
      type: "sawtooth",
      frequency: f,
      duration: 0.65,
      volume: 0.09,
      cutoff: 8,
      detune: [-6, 6],
      release: 0.04,
    });
  }
  run(channel, chime, notes("C5 E5 G5 E5 C6"), { step: 0.1, volume: 0.13, delay: 0.85 });
}
