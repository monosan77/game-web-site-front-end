// おりょうりリズムの音（Web Audio で合成する）。たたく音は台所の音（包丁・泡立て器・フライ返し・お皿）、
// 伴奏はほかのリズムゲームと違う「ブン・チャッ」の2ビート（チューバとアコーディオン）にする
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { barSeconds } from "@/app/play/[slug]/_games/rhythm/clock";
import { createVoices } from "@/app/play/[slug]/_games/rhythm/synth";
import type { StepKind } from "@/app/play/[slug]/_games/oryouriRhythm/logic";

export type Kitchen = {
  ctx: AudioContext;
  // 作業ごとのたたく音
  hit: (kind: StepKind, at: number) => void;
  // 焼く音（押している間「ジュー」と鳴り、返した関数で止める）と、離したときの「ポン」
  sizzle: (at: number) => (at: number) => void;
  pop: (at: number) => void;
  // 連打（泡立て器の「シャカ」）
  whisk: (at: number) => void;
  // 完成の「チーン」と、失敗の「ブッブー」
  chime: (at: number) => void;
  buzz: (at: number) => void;
  // 伴奏の楽器
  tuba: (frequency: number, at: number, duration: number, volume?: number) => void;
  squeeze: (frequencies: number[], at: number, duration: number, volume?: number) => void;
  shaker: (at: number, volume?: number) => void;
  snap: (at: number, volume?: number) => void;
  whistle: (frequency: number, at: number, duration: number, volume?: number) => void;
  tick: (at: number, high?: boolean) => void;
  dispose: () => void;
};

export function createKitchen(ctx: AudioContext): Kitchen {
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);
  const { tone, hiss, mode, noise } = createVoices(ctx, master);
  const on = () => isSoundEnabled();

  // フィルターを通した波形の音（チューバ・アコーディオン・口笛のもと）
  const voice = (
    type: OscillatorType,
    frequency: number,
    at: number,
    duration: number,
    volume: number,
    attack: number,
    cutoff: number,
    detune = 0,
    vibrato = 0,
  ) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.setTargetAtTime(volume * 0.7, at + attack, duration / 3);
    gain.gain.setTargetAtTime(0, at + duration, 0.04);
    oscillator.connect(filter).connect(gain).connect(master);
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 5.5;
      const depth = ctx.createGain();
      depth.gain.value = frequency * vibrato;
      lfo.connect(depth).connect(oscillator.frequency);
      lfo.start(at);
      lfo.stop(at + duration + 0.3);
    }
    oscillator.start(at);
    oscillator.stop(at + duration + 0.3);
  };

  // 包丁がまな板に当たる「トン」（板の低い響きと、刃の「チャッ」）
  const knife = (at: number) => {
    mode(165, at, 0.07, 0.42, 1.4, 0.001);
    hiss(at, 0.045, 0.3, "lowpass", 520, 1, 0.001);
    hiss(at, 0.012, 0.16, "bandpass", 3400, 1.5, 0.0005);
  };
  // 泡立て器がボウルに当たる「シャカ」（金属の細い響き）
  const whisk = (at: number) => {
    hiss(at, 0.07, 0.2, "bandpass", 6200, 0.9, 0.008);
    mode(2350, at, 0.1, 0.05, 1, 0.001);
    mode(3720, at, 0.06, 0.03, 1, 0.001);
  };
  // フライ返しがフライパンに当たる「カン」
  const spatula = (at: number) => {
    mode(610, at, 0.16, 0.22, 1, 0.001);
    mode(610 * 2.32, at, 0.08, 0.1, 1, 0.001);
    mode(610 * 3.9, at, 0.04, 0.05, 1, 0.001);
    hiss(at, 0.015, 0.12, "highpass", 3000, 0.7, 0.0005);
  };
  // お皿を置く「カチャ」（陶器の高い響き）
  const plate = (at: number) => {
    mode(2080, at, 0.08, 0.16, 1, 0.001);
    mode(3310, at, 0.05, 0.09, 1, 0.001);
    mode(4790, at, 0.03, 0.05, 1, 0.001);
    hiss(at, 0.02, 0.1, "bandpass", 5200, 3, 0.0005);
  };

  return {
    ctx,
    hit: (kind, at) => {
      if (!on()) return;
      if (kind === "cut") knife(at);
      else if (kind === "mix") whisk(at);
      else if (kind === "fry") spatula(at);
      else plate(at);
    },
    sizzle: (at) => {
      if (!on()) return () => {};
      // 油の「ジュー」（高い帯の雑音）。押している間ずっと鳴らす
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 4800;
      band.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.16, at + 0.03);
      gain.gain.setTargetAtTime(0.09, at + 0.03, 0.15);
      // パチパチ（はねる油）
      const crackle = ctx.createOscillator();
      crackle.type = "square";
      crackle.frequency.value = 23;
      const crackleDepth = ctx.createGain();
      crackleDepth.gain.value = 0.03;
      crackle.connect(crackleDepth).connect(gain.gain);
      source.connect(band).connect(gain).connect(master);
      source.start(at, Math.random() * 0.5);
      crackle.start(at);
      let stopped = false;
      return (end) => {
        if (stopped) return;
        stopped = true;
        const stopAt = Math.max(end, at + 0.03);
        gain.gain.cancelScheduledValues(stopAt);
        gain.gain.setTargetAtTime(0, stopAt, 0.04);
        source.stop(stopAt + 0.3);
        crackle.stop(stopAt + 0.3);
      };
    },
    pop: (at) => {
      if (!on()) return;
      // 返したときの「ポン」（下から上がる短い音）
      tone("sine", 330, 820, at, 0.09, 0.3);
      hiss(at, 0.02, 0.12, "bandpass", 1300, 1.2, 0.001);
    },
    whisk: (at) => on() && whisk(at),
    chime: (at) => {
      if (!on()) return;
      // 呼び鈴の「チーン」。ふたつの少しずれた響きがうなって、長く残る
      const f = 1568;
      mode(f, at, 1.6, 0.16, 1, 0.001);
      mode(f * 1.004, at, 1.6, 0.1, 1, 0.001);
      mode(f * 2.42, at, 0.7, 0.06, 1, 0.001);
      mode(f * 4.13, at, 0.3, 0.03, 1, 0.001);
      hiss(at, 0.01, 0.1, "highpass", 5000, 0.7, 0.0005);
    },
    buzz: (at) => {
      if (!on()) return;
      voice("sawtooth", 155, at, 0.16, 0.07, 0.005, 900);
      voice("sawtooth", 117, at + 0.22, 0.36, 0.07, 0.005, 800);
    },
    tuba: (frequency, at, duration, volume = 0.2) =>
      on() && voice("sawtooth", frequency, at, duration, volume, 0.025, frequency * 3.2),
    squeeze: (frequencies, at, duration, volume = 0.03) => {
      if (!on()) return;
      // アコーディオン（少しずらした2つの音を重ねて、ふくらみを出す）
      for (const frequency of frequencies) {
        voice("sawtooth", frequency, at, duration, volume, 0.015, 1700, -7);
        voice("sawtooth", frequency, at, duration, volume, 0.015, 1700, 7);
      }
    },
    shaker: (at, volume = 0.06) => on() && hiss(at, 0.05, volume, "bandpass", 6800, 0.9, 0.012),
    snap: (at, volume = 0.1) => {
      if (!on()) return;
      // 指を鳴らす「パチン」
      hiss(at, 0.03, volume, "bandpass", 2300, 4, 0.001);
      tone("sine", 1900, 1500, at, 0.015, volume * 0.3);
    },
    whistle: (frequency, at, duration, volume = 0.07) =>
      on() && voice("sine", frequency, at, duration, volume, 0.035, 4000, 0, 0.012),
    // カウント（木琴のような「ポッ」。high は小節の頭）
    tick: (at, high = false) => on() && mode(high ? 1760 : 1320, at, 0.05, 0.14, 1, 0.001),
    dispose: () => {
      master.gain.cancelScheduledValues(0);
      master.gain.value = 0;
      master.disconnect();
    },
  };
}

// 和音（ド = 0 から数えた半音。4つの音の和音で、少しおしゃれに）
const CHORDS = {
  F: [5, 9, 12, 16],
  Dm: [2, 5, 9, 12],
  Gm: [-5, -2, 2, 5],
  C7: [-2, 0, 4, 7],
  Bb: [-2, 2, 5, 9],
  Am: [-3, 0, 4, 7],
} as const;
type ChordName = keyof typeof CHORDS;
// 根音（ベース）
const ROOTS: Record<ChordName, number> = { F: 5, Dm: 2, Gm: 7, C7: 0, Bb: 10, Am: 9 };

// ヘ長調の進行（4小節でひと回り）
const PROGRESSIONS: ChordName[][] = [
  ["F", "Dm", "Gm", "C7"],
  ["F", "Bb", "Gm", "C7"],
  ["Dm", "Gm", "C7", "F"],
  ["F", "Am", "Bb", "C7"],
];

export type KitchenSong = { progression: ChordName[] };
export const createKitchenSong = (random: () => number = Math.random): KitchenSong => ({
  progression: PROGRESSIONS[Math.floor(random() * PROGRESSIONS.length)],
});

const C4 = 261.63;
const note = (semitone: number, octave = 0) => C4 * 2 ** (semitone / 12 + octave);

// 小節の種類。order: 注文（カウントと短いメロディー） / cook: 調理・完成 / close: 閉店
export type KitchenBar = "order" | "cook" | "close";

// bar 番目の小節を start から鳴らす
export function scheduleKitchen(
  kitchen: Kitchen,
  song: KitchenSong,
  bar: number,
  start: number,
  bpm: number,
  kind: KitchenBar,
) {
  const beat = barSeconds(bpm) / 4;
  const name = song.progression[bar % song.progression.length];
  const chord = CHORDS[name];
  const root = ROOTS[name];

  if (kind === "close") {
    // 閉店の最後の和音
    kitchen.tuba(note(5, -2), start, beat * 3, 0.22);
    kitchen.squeeze(
      CHORDS.F.map((s) => note(s)),
      start,
      beat * 3,
      0.035,
    );
    kitchen.whistle(note(5, 1), start, beat * 3, 0.06);
    return;
  }

  // ブン・チャッ・ブン・チャッ（1・3拍目はチューバ、2・4拍目はアコーディオンと指パッチン）
  const fifth = root + 7 > 11 ? root - 5 : root + 7;
  kitchen.tuba(note(root, -2), start, beat * 0.8);
  kitchen.tuba(note(fifth, -2), start + beat * 2, beat * 0.8, 0.18);
  kitchen.squeeze(
    chord.map((s) => note(s)),
    start + beat,
    beat * 0.45,
  );
  kitchen.squeeze(
    chord.map((s) => note(s)),
    start + beat * 3,
    beat * 0.45,
  );
  kitchen.snap(start + beat, 0.08);
  kitchen.snap(start + beat * 3, 0.08);
  // シェイカーは 8分音符で、裏拍を少し強く
  for (let i = 0; i < 8; i++) kitchen.shaker(start + (beat / 2) * i, i % 2 === 1 ? 0.06 : 0.035);
  // 4拍目の裏で、次の小節の根音の半音下からつなぐチューバ
  const next = ROOTS[song.progression[(bar + 1) % song.progression.length]];
  kitchen.tuba(note(next - 1, -2), start + beat * 3.5, beat * 0.4, 0.12);

  if (kind === "order") {
    // カウント（4つ）と、「いらっしゃいませ」の短いメロディー
    for (let i = 0; i < 4; i++) kitchen.tick(start + beat * i, i === 0);
    [note(0, 1), note(5, 1), note(9, 1)].forEach((f, i) => kitchen.whistle(f, start + (beat / 2) * i, beat * 0.4));
    kitchen.whistle(note(7, 1), start + beat * 1.5, beat * 1.3);
  }
}

// お皿の結果の音（完成の小節の2拍目）。できたら「チーン」と短いファンファーレ、失敗は「ブッブー」
export function scheduleResult(kitchen: Kitchen, at: number, bpm: number, served: boolean) {
  const beat = barSeconds(bpm) / 4;
  if (!served) {
    kitchen.buzz(at);
    return;
  }
  kitchen.chime(at);
  [note(9, 1), note(12, 1), note(17, 1)].forEach((f, i) =>
    kitchen.whistle(f, at + beat * (0.5 + i * 0.5), beat * 0.45),
  );
}
