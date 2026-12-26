// まるっとマージの効果音。顔のついた丸い生き物たちの声。合体すると、体の大きさに合った声で鳴く。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { glide, tone, voice, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";
import { createSampler } from "@/app/play/[slug]/_sound/samples";
import { MAX_LEVEL } from "@/app/play/[slug]/_games/maruttoMerge/constants";

const sample = createSampler("maruttoMerge", { drop: 1 });

// 生き物たちの合唱
const choir = (c: Channel, n: Note, duration = 0.3) => {
  voice(c, { ...n, to: n.frequency * 1.005, duration, from: "u", into: "a" });
  voice(c, { ...n, frequency: n.frequency * 1.006, to: n.frequency, duration, from: "o", into: "a" });
};

// 落とした「ぽてっ」
export function playDrop() {
  const channel = openChannel({ space: "room", reverb: 0.12 });
  if (!channel) return;
  sample(channel, "drop", { volume: 0.25, rate: 1.4 });
  voice(channel, { frequency: 520, to: 430, duration: 0.06, volume: 0.13, from: "o", into: "u" });
}

// 合体の「ぷにょ」。大きい玉ほど低い声になる
export function playMerge(level: number) {
  const channel = openChannel({ space: "room", reverb: 0.2 });
  if (!channel) return;
  const base = 760 * 2 ** (-(level - 2) / 3.6);
  sample(channel, "drop", { volume: Math.min(0.55, 0.12 + level * 0.045), rate: 1.3 - level * 0.05 });
  voice(channel, {
    frequency: base,
    to: base * 1.45,
    duration: 0.14 + level * 0.012,
    volume: 0.34,
    from: "u",
    into: "o",
  });
  tone(channel, { type: "sine", frequency: base * 0.75, delay: 0.1, duration: 0.16, volume: 0.12, vibrato: [13, 130] });
  // 大きく育つと、みんなが喜ぶ
  if (level >= MAX_LEVEL - 2) {
    for (const f of notes("C5 E5 G5")) choir(channel, { frequency: f, delay: 0.22, volume: 0.09 });
  }
}

// いちばん大きい玉どうしで消えた。大合唱
export function playVanish() {
  const channel = openChannel({ space: "room", reverb: 0.5 });
  if (!channel) return;
  glide(channel, { from: 90, to: 420, duration: 0.4, volume: 0.25 });
  notes("C4 E4 G4 C5").forEach((f, i) => choir(channel, { frequency: f, delay: 0.15 + i * 0.12, volume: 0.13 }, 0.3));
  for (const f of notes("F4 A4 C5 F5")) choir(channel, { frequency: f, delay: 0.68, volume: 0.11 }, 0.7);
}

// 終わり。しょんぼりした声
export function playGameOver() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  [440, 370, 294].forEach((f, i) => {
    voice(channel, {
      frequency: f,
      to: f * 0.8,
      delay: i * 0.28,
      duration: i === 2 ? 0.6 : 0.2,
      volume: 0.36,
      from: "a",
      into: "u",
    });
  });
}
