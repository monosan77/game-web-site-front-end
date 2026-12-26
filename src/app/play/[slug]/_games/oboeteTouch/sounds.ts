// おぼえてタッチの効果音。暗い宇宙に光がともる、電子的なこだま。マスの光を音で覚えられる。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { fm, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, run } from "@/app/play/[slug]/_sound/phrases";

// 光の音。少し遅れて、小さなこだまが2回返る
const light = (c: Channel, n: Note) => {
  [1, 0.4, 0.16].forEach((level, i) => {
    fm(c, {
      ...n,
      delay: (n.delay ?? 0) + i * 0.19,
      volume: n.volume * level,
      ratio: 2,
      index: 0.9,
      decay: 0.55,
      attack: 0.012,
    });
  });
};

// 全音を積んだ、浮かぶような音階
const SCALE = notes("Ab4 Bb4 C5 D5 E5 F#5 Ab5 Bb5 C6 D6 E6");

// マスが光る。霧のような和音が開く
export function playShow(lit: number) {
  const channel = openChannel({ space: "vast", reverb: 0.5 });
  if (!channel) return;
  for (let i = 0; i < Math.min(5, lit); i++) {
    tone(channel, {
      type: "sine",
      frequency: SCALE[i * 2],
      delay: i * 0.04,
      duration: 0.45,
      attack: 0.2,
      release: 0.5,
      volume: 0.06,
    });
  }
}

// 当たり。当てた数が増えるほど高くなる
export function playHit(index: number) {
  const channel = openChannel({ space: "vast", reverb: 0.4 });
  if (!channel) return;
  light(channel, { frequency: SCALE[Math.min(index, SCALE.length - 1)], volume: 0.2 });
}

// ミス。にごった光が、またたきながら消える
export function playMiss() {
  const channel = openChannel({ space: "vast", reverb: 0.4 });
  if (!channel) return;
  [0, 0.09, 0.2, 0.34].forEach((delay, i) => {
    fm(channel, {
      frequency: 311.13 * 0.89 ** i,
      delay,
      volume: 0.17 - i * 0.03,
      ratio: 1.41,
      index: 2.2,
      decay: 0.3,
      attack: 0.008,
    });
  });
}

// クリア。覚えた光がいっせいに瞬く
export function playClear() {
  const channel = openChannel({ space: "vast", reverb: 0.55 });
  if (!channel) return;
  run(channel, light, notes("E5 Ab5 C6 F#5 Bb5 D6"), { step: 0.06, volume: 0.09, delay: 0.1 });
}

// 終わり。遠ざかっていく
export function playOver() {
  const channel = openChannel({ space: "vast", reverb: 0.6 });
  if (!channel) return;
  notes("C5 Ab4 E4 C4").forEach((f, i) => light(channel, { frequency: f, delay: i * 0.24, volume: 0.17 - i * 0.025 }));
}
