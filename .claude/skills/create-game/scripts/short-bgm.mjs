// 紹介動画の BGM（オリジナル）を合成する。capture-short.mjs が使う。単体でも使える:
//
//   node .claude/skills/create-game/scripts/short-bgm.mjs <出力.wav> <長さ（秒）> <最後の画面が始まる秒> [前奏の小節数]
//
// 曲は一から作ったもの（100BPM・ハ長調・F G Em Am の繰り返し）なので、著作権の心配はない。
// ゲーム感の強いピコピコした音は、ユーザーが「強すぎる」と感じたので使わない（エレピとマリンバのような柔らかい音にする）。
// 最後の画面が始まるところで本編を止め、C の和音でおさめて、最後の2秒でフェードアウトする。
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const BPM = 100;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const E8 = BEAT / 2;
const TAU = 2 * Math.PI;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const CHORDS = [
  { root: 41, notes: [60, 64, 65, 69] }, // Fmaj7
  { root: 43, notes: [59, 62, 67, 71] }, // G
  { root: 40, notes: [59, 62, 64, 67] }, // Em7
  { root: 45, notes: [60, 64, 67, 69] }, // Am7
];
// メロディ（[音の高さ, 8分音符いくつ分]。null は休み）。4小節 × 2通り
const MELODY = [
  [
    [[72, 2], [69, 1], [72, 1], [76, 3], [74, 1]],
    [[74, 2], [71, 1], [74, 1], [79, 2], [76, 1], [74, 1]],
    [[76, 2], [74, 1], [71, 1], [67, 3], [71, 1]],
    [[72, 5], [null, 1], [69, 1], [71, 1]],
  ],
  [
    [[72, 1], [76, 1], [81, 2], [79, 1], [77, 1], [76, 2]],
    [[74, 1], [76, 1], [79, 2], [74, 2], [71, 2]],
    [[71, 1], [74, 1], [76, 2], [79, 1], [76, 1], [74, 2]],
    [[76, 6], [null, 2]],
  ],
];
// コードを弾く8分の位置
const COMP = [0, 3, 4, 6];

/**
 * BGM を作り、WAV（16bit・ステレオ）のバイト列を返す。
 * @param {{ total: number, end: number, introBars?: number }} options
 *   total: 曲の長さ（秒）。end: 最後の画面が始まる秒（ここで和音を鳴らしておさめる）。
 *   introBars: 前奏（ドラムとメロディのない静かな部分）の小節数。ゲームの動画は 0（すぐ見どころが始まるため）
 */
export function makeBgm({ total, end, introBars = 0 }) {
  const n = Math.floor(SR * total);
  // 本編と最後の和音を分けて作り、本編は最後の画面が始まるところで消す
  const body = [new Float32Array(n), new Float32Array(n)];
  const outro = [new Float32Array(n), new Float32Array(n)];
  let target = body;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let lp = 0;
  let hp = 0;

  function add(t, dur, fn, gain, pan = 0) {
    const s0 = Math.floor(t * SR);
    const len = Math.floor(dur * SR);
    const gl = gain * Math.min(1, 1 - pan);
    const gr = gain * Math.min(1, 1 + pan);
    for (let i = 0; i < len && s0 + i < n; i++) {
      const v = fn(i / SR, i / len);
      target[0][s0 + i] += v * gl;
      target[1][s0 + i] += v * gr;
    }
  }
  // エレピ（やわらかい FM）
  const keys = (t0, m, dur, g, pan = 0) => {
    const f = mtof(m);
    add(
      t0,
      dur + 0.6,
      (t) => {
        const idx = 1.2 * Math.exp(-t * 6);
        const v = Math.sin(TAU * f * t + idx * Math.sin(TAU * f * t)) + 0.25 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 4);
        const release = t > dur ? Math.exp(-(t - dur) * 8) : 1;
        return v * Math.exp(-t * 1.3) * release * Math.min(1, t * 400);
      },
      g,
      pan,
    );
  };
  // マリンバのような音（メロディ）と、そのこだま
  const mallet = (t0, m, dur, g = 0.2) => {
    const f = mtof(m);
    add(
      t0,
      Math.max(dur, 0.4) + 0.8,
      (t) =>
        (Math.sin(TAU * f * t) +
          0.35 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 25) +
          0.15 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 5)) *
        Math.exp(-t * 2.6) *
        Math.min(1, t * 600),
      g,
      -0.1,
    );
    add(t0 + BEAT * 0.75, 1.2, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 3.5), g * 0.18, 0.55);
  };
  const bass = (t0, m, dur, g = 0.3) => {
    const f = mtof(m);
    add(
      t0,
      dur,
      (t, k) =>
        (Math.sin(TAU * f * t) + 0.18 * Math.sin(TAU * 2 * f * t)) *
        Math.min(1, t * 150) *
        Math.min(1, (1 - k) * 12) *
        (0.8 + 0.2 * Math.exp(-t * 4)),
      g,
    );
  };
  const kick = (t0, g = 0.32) =>
    add(t0, 0.4, (t) => Math.sin(TAU * (48 * t + (70 / 25) * (1 - Math.exp(-t * 25)))) * Math.exp(-t * 8), g);
  const clap = (t0, g = 0.1) =>
    add(
      t0,
      0.25,
      (t) => {
        lp += (rnd() - lp) * 0.35;
        return lp * (Math.exp(-t * 16) + (t > 0.012 ? 0.5 * Math.exp(-(t - 0.012) * 30) : 0));
      },
      g,
      0.1,
    );
  const shaker = (t0, g) =>
    add(
      t0,
      0.07,
      (t) => {
        const x = rnd();
        const y = x - hp;
        hp = x;
        return y * Math.sin(Math.PI * Math.min(1, t / 0.07));
      },
      g,
      0.35,
    );
  const pad = (t0, notes, dur, g = 0.03) => {
    for (const [i, m] of notes.entries()) {
      const f = mtof(m);
      add(
        t0,
        dur,
        (t, k) =>
          (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.004 * t)) * Math.min(1, t * 2) * Math.min(1, (1 - k) * 5),
        g,
        i % 2 ? 0.45 : -0.45,
      );
    }
  };
  const swell = (t0, dur, g = 0.05) =>
    add(
      t0,
      dur,
      (t, k) => {
        lp += (rnd() - lp) * (0.02 + 0.2 * k);
        return lp * k * k;
      },
      g,
    );
  const chime = (t0, m, g) => {
    const f = mtof(m);
    add(
      t0,
      2,
      (t) => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 2.2),
      g,
      rnd() * 0.6,
    );
  };

  // 本編
  const intro = introBars * BAR;
  for (let b = 0; b * BAR < end - 0.01; b++) {
    const t = b * BAR;
    const chord = CHORDS[b % 4];
    if (b < introBars) {
      pad(t, chord.notes.map((m) => m + 12), BAR + 0.3, 0.045);
      chord.notes.forEach((m, i) => keys(t + i * 0.09, m, BAR * 0.9, 0.09, i % 2 ? 0.3 : -0.3));
      keys(t + BEAT * 2, chord.notes[3] + 12, BEAT * 1.5, 0.06, 0.4);
      continue;
    }
    pad(t, chord.notes.map((m) => m + 12), BAR + 0.3, 0.022);
    for (const s of COMP) {
      chord.notes.forEach((m, i) => keys(t + s * E8 + i * 0.006, m, E8 * (s === 4 ? 1.6 : 0.9), 0.045, i % 2 ? 0.3 : -0.3));
    }
    bass(t, chord.root, BEAT * 1.4);
    bass(t + BEAT * 1.5, chord.root + 12, BEAT * 0.45, 0.18);
    bass(t + BEAT * 2, chord.root + 7, BEAT * 1.4, 0.26);
    bass(t + BEAT * 3.5, chord.root, BEAT * 0.45, 0.2);
    kick(t);
    kick(t + BEAT * 2.5, 0.22);
    clap(t + BEAT);
    clap(t + BEAT * 3);
    for (let i = 0; i < 16; i++) shaker(t + (i * E8) / 2, i % 4 === 2 ? 0.05 : 0.025);
    const k = b - introBars;
    let p = t;
    for (const [m, len] of MELODY[Math.floor(k / 4) % 2][k % 4]) {
      if (m && p < end) mallet(p, m, len * E8);
      p += len * E8;
    }
  }
  if (introBars > 0) swell(Math.max(0, intro - BAR), BAR);

  // 最後の画面: C の和音でおさめる
  target = outro;
  bass(end, 36, 3.8, 0.3);
  kick(end, 0.28);
  [48, 55, 60, 64, 67, 71, 74].forEach((m, i) => keys(end + i * 0.05, m, 3.2, 0.05, i % 2 ? 0.35 : -0.35));
  pad(end, [72, 76, 79, 83], 4, 0.025);
  [84, 88, 91, 95].forEach((m, i) => chime(end + 0.3 + i * 0.22, m, 0.035));
  mallet(end, 79, 2, 0.18);

  // 仕上げ: 本編を最後の画面で消し、少しこもらせて柔らかく押さえ、最後の2秒でフェードアウト
  const out = [new Float32Array(n), new Float32Array(n)];
  let peak = 0;
  for (let c = 0; c < 2; c++) {
    let f = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const cut = t < end ? 1 : Math.max(0, 1 - (t - end) / 0.25);
      const fade = t > total - 2 ? Math.max(0, (total - t) / 2) : 1;
      f += (body[c][i] * cut + outro[c][i] - f) * 0.45;
      out[c][i] = Math.tanh(f * 1.1) * fade;
      peak = Math.max(peak, Math.abs(out[c][i]));
    }
  }
  const wav = Buffer.alloc(44 + n * 4);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + n * 4, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(n * 4, 40);
  const gain = 0.89 / (peak || 1);
  for (let i = 0; i < n; i++) {
    wav.writeInt16LE(Math.round(out[0][i] * gain * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round(out[1][i] * gain * 32767), 46 + i * 4);
  }
  return wav;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [out, total, end, introBars] = process.argv.slice(2);
  if (!out || !total || !end) {
    console.error("使い方: node short-bgm.mjs <出力.wav> <長さ（秒）> <最後の画面が始まる秒> [前奏の小節数]");
    process.exit(1);
  }
  writeFileSync(out, makeBgm({ total: Number(total), end: Number(end), introBars: Number(introBars ?? 0) }));
  console.log(`${out} を作りました`);
}
