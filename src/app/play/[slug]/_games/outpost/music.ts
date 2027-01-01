// 第七採掘基地の BGM。地図の曲・章ごとの曲4つ・ボスの曲。鳴らす仕組みは _sound/bgm.ts。
// 章の曲は、迎撃の前は低い音と和音だけで静かに、敵が来たら太鼓と旋律が入り、終盤はさらに厚くなる（level 0〜2）
import { fm, glide, pluck, strike, sweep, tone } from "@/app/play/[slug]/_sound/instruments";
import type { Channel } from "@/app/play/[slug]/_sound/mixer";
import type { Song } from "@/app/play/[slug]/_sound/bgm";
import { notes } from "@/app/play/[slug]/_sound/phrases";

type Voice = (channel: Channel, frequency: number, duration: number) => void;

type Score = {
  bpm: number;
  space: Song["space"];
  reverb: number;
  // 1小節ごとの和音。下から順に並べ、はじめの音をベースに使う
  chords: string;
  // 旋律。小節を | で区切り、「音名/16分音符いくつぶん」を並べる（- は休み）
  melody: string;
  lead: Voice;
  // 和音を1音ずつ刻む音。pattern は16分音符16個ぶんで、数字は和音の何番目か（3 は1オクターブ上の根音）
  arp: { pattern: string; voice: Voice };
  // ベース。R 根音・5 五度・O 1オクターブ上
  bass: string;
  // 太鼓。x は強く、o は軽く。anvil は鉄板をたたく音
  drums: { kick: string; snare: string; hat: string; anvil?: string };
  // 和音を伸ばす音の大きさ
  pad: number;
};

// 左右に少しずらして置く
function aside(channel: Channel, pan: number): Channel {
  const panner = channel.ctx.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(channel.output);
  return { ...channel, output: panner };
}

const kick = (c: Channel, volume: number) => {
  glide(c, { from: 135, to: 42, duration: 0.2, volume: 0.34 * volume });
  sweep(c, { filter: "lowpass", from: 2400, to: 300, duration: 0.03, volume: 0.07 * volume });
};
const snare = (c: Channel, volume: number) => {
  glide(c, { from: 250, to: 150, duration: 0.08, volume: 0.1 * volume });
  sweep(c, { filter: "bandpass", from: 2600, to: 1300, duration: 0.17, volume: 0.17 * volume, q: 0.7 });
};
const hat = (c: Channel, volume: number) =>
  sweep(c, { filter: "highpass", from: 8500, to: 7000, duration: 0.05, volume: 0.045 * volume });
// 鉄板をたたく音。基地らしさを出す
const anvil = (c: Channel, volume: number) =>
  strike(c, { frequency: 510, volume: 0.035 * volume }, [
    [1, 1, 0.3],
    [2.76, 0.7, 0.2],
    [5.4, 0.35, 0.1],
  ]);
const crash = (c: Channel) =>
  sweep(c, { filter: "highpass", from: 6000, to: 3200, duration: 1.6, volume: 0.05, attack: 0.01 });

const bass = (c: Channel, frequency: number, duration: number, volume: number) =>
  tone(c, { frequency, volume, type: "sawtooth", duration, attack: 0.008, release: 0.06, cutoff: 6, cutoffTo: 2.5 });
const sub = (c: Channel, frequency: number, duration: number, volume: number) =>
  tone(c, { frequency, volume, type: "sine", duration, attack: 0.02, release: 0.12 });
const pad = (c: Channel, frequency: number, duration: number, volume: number) =>
  tone(c, {
    frequency,
    volume,
    type: "sawtooth",
    duration,
    attack: duration * 0.3,
    release: 0.7,
    cutoff: 2.2,
    cutoffTo: 3.6,
    detune: [-8, 7],
  });

// 荒野の鉄弦ギター
const twang: Voice = (c, frequency, duration) => {
  pluck(c, { frequency, volume: 0.19, decay: Math.max(1, duration * 1.6), brightness: 0.55, bend: 1.012 });
  pluck(c, { frequency: frequency / 2, volume: 0.09, decay: 1.2, brightness: 0.35 });
};
// 凍った鐘
const iceBell: Voice = (c, frequency, duration) => {
  fm(c, { frequency: frequency * 2, volume: 0.038, ratio: 3.5, index: 1.1, decay: Math.max(1.4, duration * 2) });
  tone(c, {
    frequency,
    volume: 0.05,
    type: "triangle",
    duration,
    attack: 0.06,
    release: 0.3,
    cutoff: 5,
    vibrato: [4.6, 9],
  });
};
// 低い金管。精錬所とボス
const horn: Voice = (c, frequency, duration) =>
  tone(c, {
    frequency,
    volume: 0.066,
    type: "sawtooth",
    duration: duration * 0.9,
    attack: 0.03,
    release: 0.16,
    cutoff: 2.4,
    cutoffTo: 4.5,
    detune: [-7, 6],
  });
// 敵の中枢の、冷たいシンセ
const signal: Voice = (c, frequency, duration) =>
  tone(c, {
    frequency,
    volume: 0.034,
    type: "square",
    duration: duration * 0.88,
    attack: 0.012,
    release: 0.14,
    cutoff: 4.5,
    detune: [-5, 5],
    vibrato: [5.4, 8],
  });
// 夜の基地の、遠い電子ピアノ
const lamp: Voice = (c, frequency, duration) =>
  fm(c, { frequency, volume: 0.085, ratio: 1, index: 1.1, decay: Math.max(1.6, duration * 1.8), attack: 0.01 });

// 刻む音
const muted: Voice = (c, frequency) => pluck(c, { frequency, volume: 0.085, decay: 0.35, brightness: 0.4 });
const drop: Voice = (c, frequency) =>
  fm(c, { frequency: frequency * 2, volume: 0.024, ratio: 2, index: 0.9, decay: 0.7 });
const pulse: Voice = (c, frequency, duration) =>
  tone(c, {
    frequency,
    volume: 0.032,
    type: "sawtooth",
    duration: duration * 0.5,
    attack: 0.004,
    release: 0.05,
    cutoff: 7,
    cutoffTo: 2,
    q: 4,
  });

type Event = { frequency: number; length: number };
function readMelody(text: string) {
  const events = new Map<number, Event>();
  const bars = text.trim().split("|");
  bars.forEach((bar, index) => {
    let at = index * 16;
    for (const item of bar.trim().split(/\s+/)) {
      const [name, length] = item.split("/");
      if (name !== "-") events.set(at, { frequency: notes(name)[0], length: Number(length) });
      at += Number(length);
    }
  });
  return { events, bars: bars.length };
}

// 譜面を、1小節ずつ進む曲にする
function compose(score: Score, gentle = false): Song {
  const chords = score.chords
    .trim()
    .split("|")
    .map((names) => notes(names.trim()));
  const { events, bars } = readMelody(score.melody);
  const { arp, drums, lead } = score;
  return {
    bpm: score.bpm,
    space: score.space,
    reverb: score.reverb,
    play(channel, step, sixteenth, level) {
      const at = step % 16;
      const bar = Math.floor(step / 16);
      const round = Math.floor(bar / bars);
      const [root, ...upper] = chords[bar % chords.length];
      const last = bar % 8 === 7;

      if (at === 0) {
        for (const [i, frequency] of upper.entries()) {
          pad(aside(channel, (i - 1) * 0.5), frequency, sixteenth * 15, score.pad);
        }
        if (level === 0) sub(channel, root, sixteenth * 13, 0.12);
        else if (bar % 8 === 0) crash(channel);
      }

      const tick = Number(arp.pattern[at]);
      if (!Number.isNaN(tick) && (level > 0 || gentle || at % 4 === 0)) {
        const frequency = tick === 3 ? upper[0] * 2 : upper[tick];
        arp.voice(aside(channel, at % 4 < 2 ? -0.35 : 0.35), frequency, sixteenth * 2);
      }

      // 旋律は、3周に1周は休む（同じ曲を長く聞いても飽きないように）
      const note = events.get((bar % bars) * 16 + at);
      if (note && (gentle || level > 0) && round % 3 !== 2) {
        lead(channel, note.frequency, note.length * sixteenth);
        // 終盤は、1オクターブ下を重ねて厚くする
        if (level >= 2) bass(aside(channel, 0.25), note.frequency / 2, note.length * sixteenth * 0.8, 0.045);
      }
      if (level === 0) return;

      const low = score.bass[at];
      if (low !== ".") {
        const frequency = root * (low === "5" ? 1.5 : low === "O" ? 2 : 1);
        bass(channel, frequency, sixteenth * 1.5, 0.15);
        sub(channel, root, sixteenth * 1.4, 0.1);
      }
      const hit = (pattern: string | undefined) => (pattern?.[at] === "x" ? 1 : pattern?.[at] === "o" ? 0.5 : 0);
      if (hit(drums.kick)) kick(channel, hit(drums.kick));
      // 8小節ごとに、つなぎのスネアを入れる
      const fill = last && at >= 12 ? 0.45 + (at - 12) * 0.15 : 0;
      if (hit(drums.snare) || fill) snare(channel, Math.max(hit(drums.snare), fill));
      const ticks = hit(drums.hat) || (level >= 2 ? 0.35 : 0);
      if (ticks) hat(aside(channel, 0.3), ticks);
      if (hit(drums.anvil)) anvil(aside(channel, -0.4), hit(drums.anvil));
    },
  };
}

// 地図と強化の画面。見張りの夜のような、静かな曲
export const BASE_SONG = compose(
  {
    bpm: 76,
    space: "outdoor",
    reverb: 0.35,
    chords:
      "D2 A3 D4 F4 | Bb1 Bb3 D4 F4 | F2 A3 C4 F4 | C2 G3 C4 E4 | G2 G3 Bb3 D4 | Bb1 F3 Bb3 D4 | A1 A3 D4 E4 | A1 A3 C#4 E4",
    melody: "A4/6 F4/2 D4/8 | F4/8 -/8 | C5/6 A4/2 F4/8 | G4/12 -/4 | Bb4/6 G4/2 D4/8 | F4/8 D4/8 | E4/16 | -/16",
    lead: lamp,
    arp: { pattern: "0...1...2...1...", voice: drop },
    bass: "................",
    drums: { kick: "", snare: "", hat: "" },
    pad: 0.02,
  },
  true,
);

// 第1章 赤砂の荒野: 鉄弦のギターと、地面を踏むような太鼓
const WASTELAND = compose({
  bpm: 104,
  space: "outdoor",
  reverb: 0.22,
  chords: `D2 A3 D4 F4 | D2 A3 D4 F4 | Bb1 Bb3 D4 F4 | C2 G3 C4 E4 | D2 A3 D4 F4 | F2 A3 C4 F4 | G2 G3 Bb3 D4 | A1 A3 C#4 E4
    | Bb1 Bb3 D4 F4 | C2 G3 C4 E4 | D2 A3 D4 F4 | D2 A3 D4 F4 | G2 G3 Bb3 D4 | Bb1 Bb3 D4 F4 | A1 A3 C#4 E4 | A1 A3 C#4 E4`,
  melody: `A4/6 G4/2 F4/4 E4/4 | D4/12 -/4 | D4/4 F4/4 Bb4/6 A4/2 | G4/12 E4/4
    | A4/6 D5/2 C5/4 A4/4 | C5/6 A4/2 F4/8 | Bb4/6 A4/2 G4/4 D4/4 | A4/8 C#5/8
    | D5/8 C5/4 Bb4/4 | C5/8 G4/4 E4/4 | F4/4 A4/4 D5/8 | D5/4 C5/4 A4/8
    | Bb4/6 C5/2 D5/4 G4/4 | F5/6 D5/2 Bb4/8 | E5/8 C#5/4 A4/4 | A4/12 -/4`,
  lead: twang,
  arp: { pattern: "0.1.2.1.0.1.2.1.", voice: muted },
  bass: "R..R..R.R..R..5.",
  drums: { kick: "x.....x.x.......", snare: "....x.......x..o", hat: "o.x.o.x.o.x.o.x.", anvil: "............x..." },
  pad: 0.014,
});

// 第2章 白銀の凍土: 鐘と長い響き。広くて冷たい
const FROST = compose({
  bpm: 92,
  space: "vast",
  reverb: 0.3,
  chords: `E2 G3 B3 E4 | C2 G3 C4 E4 | G2 G3 B3 D4 | D2 A3 D4 F#4 | E2 G3 B3 E4 | C2 G3 C4 E4 | A1 A3 C4 E4 | B1 A3 B3 D#4
    | C2 G3 C4 E4 | D2 A3 D4 F#4 | E2 G3 B3 E4 | G2 G3 B3 D4 | A1 A3 C4 E4 | C2 G3 C4 E4 | B1 A3 B3 D#4 | B1 A3 B3 D#4`,
  melody: `B4/8 G4/4 F#4/4 | E4/8 G4/8 | D5/8 B4/4 A4/4 | A4/12 F#4/4
    | G4/4 B4/4 E5/8 | G5/6 F#5/2 E5/8 | C5/8 A4/4 E4/4 | B4/8 D#5/8
    | E5/8 D5/4 C5/4 | D5/8 A4/4 F#4/4 | G4/4 B4/4 E5/8 | D5/8 B4/8
    | C5/6 B4/2 A4/8 | G4/8 C5/4 E5/4 | D#5/8 F#5/4 D#5/4 | B4/12 -/4`,
  lead: iceBell,
  arp: { pattern: "0.2.1.3.2.1.0.2.", voice: drop },
  bass: "R.....R.R...5...",
  drums: { kick: "x.......x.x.....", snare: "....x.......x...", hat: "..o...x...o...x." },
  pad: 0.018,
});

// 第3章 黒煙の精錬所: 鉄をたたく拍と、低い金管
const FOUNDRY = compose({
  bpm: 114,
  space: "hall",
  reverb: 0.16,
  chords: `C2 G3 C4 Eb4 | C2 G3 C4 Eb4 | Db2 Ab3 Db4 F4 | C2 G3 C4 Eb4 | C2 G3 C4 Eb4 | Ab1 Ab3 C4 Eb4 | F2 Ab3 C4 F4 | G1 G3 B3 D4
    | Ab1 Ab3 C4 Eb4 | Bb1 F3 Bb3 D4 | C2 G3 C4 Eb4 | C2 G3 C4 Eb4 | F2 Ab3 C4 F4 | Db2 Ab3 Db4 F4 | G1 G3 B3 D4 | G1 G3 B3 D4`,
  melody: `C4/4 Eb4/2 C4/2 G4/8 | G4/4 F4/2 Eb4/2 C4/8 | Db4/4 F4/4 Ab4/8 | G4/6 Eb4/2 C4/8
    | C4/4 Eb4/2 G4/2 C5/8 | C5/4 Bb4/2 Ab4/2 Eb4/8 | Ab4/6 G4/2 F4/8 | G4/8 B4/8
    | C5/8 Eb5/4 C5/4 | D5/8 Bb4/4 F4/4 | Eb5/6 D5/2 C5/4 G4/4 | C5/12 -/4
    | Ab4/4 C5/4 F5/8 | F5/6 Eb5/2 Db5/8 | D5/8 B4/4 G4/4 | G4/12 -/4`,
  lead: horn,
  arp: { pattern: "0..0..1.0..0..2.", voice: pulse },
  bass: "R.RR..R.R.RR..O.",
  drums: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", anvil: "x..o..x...x..o.." },
  pad: 0.013,
});

// 第4章 敵の中枢: 休みなく刻む電子音
const CITADEL = compose({
  bpm: 124,
  space: "vast",
  reverb: 0.14,
  chords: `F#2 A3 C#4 F#4 | D2 A3 D4 F#4 | A1 A3 C#4 E4 | E2 G#3 B3 E4 | F#2 A3 C#4 F#4 | D2 A3 D4 F#4 | B1 F#3 B3 D4 | C#2 G#3 C#4 F4
    | D2 A3 D4 F#4 | E2 G#3 B3 E4 | F#2 A3 C#4 F#4 | A1 A3 C#4 E4 | B1 F#3 B3 D4 | D2 A3 D4 F#4 | C#2 G#3 C#4 F4 | C#2 G#3 C#4 F4`,
  melody: `C#5/6 A4/2 F#4/8 | A4/4 F#4/4 D5/8 | E5/6 C#5/2 A4/8 | B4/8 G#4/8
    | F#4/4 A4/4 C#5/4 F#5/4 | F#5/6 E5/2 D5/8 | D5/4 C#5/4 B4/8 | C#5/8 F5/8
    | F#5/8 E5/4 D5/4 | E5/8 B4/8 | C#5/4 A4/4 F#4/8 | E5/8 C#5/8
    | D5/6 C#5/2 B4/8 | A4/4 D5/4 F#5/8 | F5/8 G#5/4 F5/4 | C#5/12 -/4`,
  lead: signal,
  arp: { pattern: "0121312101213121", voice: pulse },
  bass: "R.R.R.O.R.R.R.5.",
  drums: { kick: "x...x...x...x.o.", snare: "....x.......x...", hat: "o.x.o.x.o.x.o.xo" },
  pad: 0.013,
});

// ボス
const BOSS = compose({
  bpm: 138,
  space: "hall",
  reverb: 0.16,
  chords: `E2 G3 B3 E4 | E2 G3 B3 E4 | F2 A3 C4 F4 | E2 G3 B3 E4 | E2 G3 B3 E4 | C2 G3 C4 E4 | A1 A3 C4 E4 | B1 F#3 B3 D#4
    | C2 G3 C4 E4 | D2 A3 D4 F#4 | E2 G3 B3 E4 | E2 G3 B3 E4 | F2 A3 C4 F4 | A1 A3 C4 E4 | B1 F#3 B3 D#4 | B1 F#3 B3 D#4`,
  melody: `E4/2 E4/2 G4/4 B4/8 | B4/4 A4/2 G4/2 E4/8 | F4/4 A4/4 C5/8 | B4/6 G4/2 E4/8
    | E4/2 G4/2 B4/4 E5/8 | E5/4 D5/2 C5/2 G4/8 | A4/4 C5/4 E5/8 | D#5/8 F#5/8
    | G5/8 E5/4 C5/4 | F#5/8 D5/4 A4/4 | G5/4 F#5/2 E5/2 B4/8 | E5/12 -/4
    | F5/6 E5/2 C5/4 A4/4 | E5/8 C5/4 A4/4 | D#5/4 F#5/4 B5/8 | B4/12 -/4`,
  lead: horn,
  arp: { pattern: "0.1.2.1.0.1.2.3.", voice: pulse },
  bass: "RRR.RRR.RRR.R.O.",
  drums: { kick: "x...x..xx...x...", snare: "....x.......x..o", hat: "x.o.x.o.x.o.x.o.", anvil: "x.......x......." },
  pad: 0.014,
});

const CHAPTER_SONGS = [WASTELAND, FROST, FOUNDRY, CITADEL];

type Situation = {
  // 何番目の章か（0 から）
  chapter: number;
  wave: number;
  waves: number;
  // いま戦場にいる敵に、章のボス・中ボスがいるか
  boss: "boss" | "elite" | null;
  over: boolean;
};

// 戦場の様子に合う曲と盛り上がり。決着がついたら止めて、結果の音を聞かせる
export function songFor({ chapter, wave, waves, boss, over }: Situation): { song: Song | null; level: number } {
  if (over) return { song: null, level: 0 };
  if (boss === "boss") return { song: BOSS, level: 2 };
  const level = wave === 0 ? 0 : boss || wave > waves * 0.7 ? 2 : 1;
  return { song: CHAPTER_SONGS[chapter], level };
}
