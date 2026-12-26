// リバーシの効果音。格式のある洋館の盤上遊戯。磁石の石と、チェンバロ。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { pluck, strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import { FLIP_STAGGER_MS } from "@/app/play/[slug]/_games/reversi/constants";

const sample = createSampler("reversi", { disc: 2, flip: 2 });

// チェンバロ。爪が弦をはじく鋭い音に、1オクターブ上の弦が重なる
const harpsichord = (c: Channel, n: Note) => {
  pluck(c, { ...n, decay: 0.9, brightness: 0.95 });
  pluck(c, { ...n, frequency: n.frequency * 2, volume: n.volume * 0.5, decay: 0.6, brightness: 1 });
};

// 石を置く「カツッ」と、返る石の「パタパタ」（遠い石ほど遅れる）。CPU の手は少し低い音
export function playPlace(distances: number[], byCpu: boolean) {
  const channel = openChannel({ space: "hall", reverb: 0.15 });
  if (!channel) return;
  sample(channel, "disc", { volume: 0.35, rate: byCpu ? 0.8 : 1 });
  const sorted = [...distances].sort((a, b) => a - b);
  sorted.forEach((distance, i) => {
    const delay = 0.06 + (distance * FLIP_STAGGER_MS) / 1000 + i * 0.012;
    sample(channel, "flip", { delay, volume: 0.2, rate: 0.5 + i * 0.035 });
    strike(channel, { frequency: 540 + i * 40, delay, volume: 0.07 }, [
      [1, 1, 0.05],
      [2.9, 0.5, 0.02],
    ]);
  });
}

// パス
export function playPass() {
  const channel = openChannel({ space: "hall", reverb: 0.3 });
  if (!channel) return;
  run(channel, harpsichord, notes("D5 A4"), { step: 0.13, volume: 0.16 });
}

// 勝った。バロック風の装飾をつけた終止
export function playWin() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  run(channel, harpsichord, notes("A4 B4 C#5 D5 E5 F#5 E5 F#5 E5"), { step: 0.065, volume: 0.15, delay: 0.1 });
  run(channel, harpsichord, notes("D3 A3 D4 F#4 A4 D5"), { step: 0.03, volume: 0.15, delay: 0.75 });
}

// 引き分け。解決しない和音
export function playDraw() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  run(channel, harpsichord, notes("A3 D4 E4 A4"), { step: 0.045, volume: 0.17, delay: 0.1 });
}

// 負けた。短調の終止
export function playLose() {
  const channel = openChannel({ space: "hall", reverb: 0.4 });
  if (!channel) return;
  run(channel, harpsichord, notes("A4 G4 F4 E4"), { step: 0.17, volume: 0.17, delay: 0.1 });
  run(channel, harpsichord, notes("D3 A3 D4 F4"), { step: 0.05, volume: 0.17, delay: 0.85 });
}
