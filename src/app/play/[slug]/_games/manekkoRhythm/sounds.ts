// まねっこリズムの終わりの音。せんせいとあなたのかけあいで締める（遊んでいる間の音は rhythm/synth.ts）。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";

// ボンゴ。張った皮の、高くはずむ響き
const bongo = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.2],
    [1.59, 0.5, 0.1],
    [2.3, 0.3, 0.06],
    [5.2, 0.15, 0.015],
  ]);

// せんせい（左）の「タンタカタン」に、あなた（右）がゆっくり低くまねして、最後は2人そろって「ドン」
export function playEnd() {
  const teacher = openChannel({ space: "hall", reverb: 0.25, pan: -0.5 });
  const you = openChannel({ space: "hall", reverb: 0.25, pan: 0.5 });
  if (!teacher || !you) return;
  const call = [0, 0.15, 0.225, 0.3];
  call.forEach((delay, i) => bongo(teacher, { frequency: [440, 349, 349, 440][i], delay: 0.05 + delay, volume: 0.32 }));
  call.forEach((delay, i) =>
    bongo(you, { frequency: [294, 233, 233, 196][i], delay: 0.6 + delay * 1.6, volume: 0.32 }),
  );
  bongo(teacher, { frequency: 175, delay: 1.4, volume: 0.3 });
  bongo(you, { frequency: 131, delay: 1.4, volume: 0.36 });
  // 「おしまい」の、のんびりした低い声のような音
  tone(you, { type: "triangle", frequency: 175, to: 117, delay: 1.4, duration: 0.35, volume: 0.13, vibrato: [6, 25] });
}
