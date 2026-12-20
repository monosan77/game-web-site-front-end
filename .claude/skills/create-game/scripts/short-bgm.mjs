// 紹介動画の BGM（オリジナル）を合成する。capture-short.mjs が使う。単体でも使える:
//
//   node .claude/skills/create-game/scripts/short-bgm.mjs <出力.wav> <長さ（秒）> <最後の画面が始まる秒> [曲調] [種]
//
// 曲は一から作る（借りない）ので、著作権の心配はない。動画ごとに同じ曲にならないよう、次の3つで変える:
//   - 曲調（style）: calm（パズル向けのゆったり）・pop（明るい）・drive（アクション向けのノリ）・dusk（暗めでしっとり。ダンジョンなど）。
//     テンポ・コード・音色・ドラムが変わる
//   - 種（seed）: メロディと調をここから作る。ゲームの slug を渡すと、ゲームごとにちがうメロディになる
//   - 見どころ（accents）: 動画の見どころの秒に音を重ねる。big は4ライン消しや爆弾のような大きい見せ場（きらっと上がる音とシンバル）、
//     small はリンゴを食べたなどの小さい出来事（鈴の音1つ）、toll は倒れた・墓標が建ったなどの重い瞬間（低い鐘）
// ゲーム感の強いピコピコした音（矩形波）は、ユーザーが「強すぎる」と感じたので使わない。
// 最後の画面が始まるところで本編を止め、主和音でおさめて、最後の2秒（最後の画面が短いときはもっと短く）でフェードアウトする。
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const TAU = 2 * Math.PI;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 曲調。chords は [根音, 和音の音] の並び（ハ長調で書き、調は種で移す）
const STYLES = {
  calm: {
    bpm: 88,
    chords: [
      [41, [60, 64, 65, 69]], // Fmaj7
      [40, [59, 62, 64, 67]], // Em7
      [38, [60, 62, 65, 69]], // Dm7
      [36, [59, 60, 64, 67]], // Cmaj7
    ],
    home: [36, [60, 64, 67, 71, 74]],
    drums: "soft",
    lead: "bell",
  },
  pop: {
    bpm: 100,
    chords: [
      [41, [60, 64, 65, 69]], // Fmaj7
      [43, [59, 62, 67, 71]], // G
      [40, [59, 62, 64, 67]], // Em7
      [45, [60, 64, 67, 69]], // Am7
    ],
    home: [36, [60, 64, 67, 71, 74]],
    drums: "pop",
    lead: "mallet",
  },
  drive: {
    bpm: 116,
    chords: [
      [45, [60, 64, 67, 69]], // Am7
      [41, [60, 65, 69, 72]], // F
      [36, [60, 64, 67, 72]], // C
      [43, [59, 62, 67, 71]], // G
    ],
    home: [45, [57, 60, 64, 67, 71]],
    drums: "drive",
    lead: "pluck",
  },
  // 暗めでしっとり（短調）。エレピのメロディに、控えめなドラム
  dusk: {
    bpm: 96,
    chords: [
      [45, [60, 64, 67, 71]], // Am(add9) の形
      [41, [60, 64, 65, 69]], // Fmaj7
      [38, [60, 62, 65, 69]], // Dm7
      [40, [59, 62, 64, 68]], // E7
    ],
    home: [45, [57, 60, 64, 67, 71]],
    drums: "soft",
    lead: "epiano",
  },
};
const SCALE = [0, 2, 4, 5, 7, 9, 11];
// 1小節（8分音符8つ）のリズムの型。数字は長さ（8分いくつ分）。負の数は休み
const RHYTHMS = [
  [2, 1, 1, 3, 1],
  [1, 1, 2, 1, 1, 2],
  [3, 1, 2, 2],
  [2, 2, 1, 1, 2],
  [1, 1, 1, 1, 2, -1, 1],
  [2, 1, 1, 2, 2],
];

function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h || 1;
}

// 種からメロディを作る。4小節ずつ「型 → 同じ型を次の和音で → 新しい型 → 長い音でおさめる」にし、2回目は少し高いところで動かす
function makeMelody(style, random) {
  const phrases = [];
  for (let v = 0; v < 2; v++) {
    const motif = RHYTHMS[Math.floor(random() * RHYTHMS.length)];
    let answer = RHYTHMS[Math.floor(random() * RHYTHMS.length)];
    if (answer === motif) answer = RHYTHMS[(RHYTHMS.indexOf(motif) + 1) % RHYTHMS.length];
    const shapes = [motif, motif, answer, [4, 2, -2]];
    // 2回目は少し高いところから始める
    let prev = v === 0 ? 72 : 76;
    const bars = shapes.map((rhythm, bar) => {
      const tones = style.chords[bar][1].map((m) => m + 12);
      return rhythm.map((len, i) => {
        if (len < 0) return [null, -len];
        // 強い拍は和音の音、それ以外は音階の近い音へ動く
        const strong = i === 0 || len >= 2;
        let next;
        if (strong) {
          next = tones.reduce((a, b) => (Math.abs(b - prev) < Math.abs(a - prev) ? b : a));
          if (random() < 0.25) next = tones[Math.floor(random() * tones.length)];
        } else {
          const step = random() < 0.5 ? 1 : -1;
          const deg = SCALE.indexOf(((prev % 12) + 12) % 12);
          const d = deg < 0 ? 0 : deg + step;
          next = prev - (((prev % 12) + 12) % 12) + SCALE[(d + 7) % 7] + (d >= 7 ? 12 : d < 0 ? -12 : 0);
        }
        next = Math.max(67, Math.min(88, next));
        prev = next;
        return [next, len];
      });
    });
    // 最後の音は根音か3度でおさめる
    const last = bars[3][0];
    last[0] = style.chords[3][1][1] + 12;
    phrases.push(bars);
  }
  return phrases;
}

/**
 * BGM を作り、WAV（16bit・ステレオ）のバイト列を返す。
 * @param {{ total: number, end: number, style?: "calm" | "pop" | "drive" | "dusk", seed?: string,
 *   accents?: { at: number, kind: "big" | "small" | "toll" }[], introBars?: number }} options
 *   total: 曲の長さ（秒）。end: 最後の画面が始まる秒。introBars: 前奏（ドラムとメロディのない部分）の小節数。ゲームの動画は 0
 */
export function makeBgm({ total, end, style: styleName = "pop", seed = "pikopla", accents = [], introBars = 0 }) {
  const style = STYLES[styleName] ?? STYLES.pop;
  const BEAT = 60 / style.bpm;
  const BAR = BEAT * 4;
  const E8 = BEAT / 2;
  let state = (hash(seed) % 2147483646) + 1;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  // 調: ハ長調から −2〜+3 半音の範囲で移す
  const key = [0, 2, -2, 1, 3, -1][hash(seed + "key") % 6];
  const melody = makeMelody(style, random);
  const n = Math.floor(SR * total);
  // 本編・最後の和音・見どころの音を分けて作り、本編は最後の画面で消す
  const body = [new Float32Array(n), new Float32Array(n)];
  const outro = [new Float32Array(n), new Float32Array(n)];
  let target = body;
  let noise = 7;
  const rnd = () => ((noise = (noise * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let lp = 0;
  let hp = 0;

  function add(t, dur, fn, gain, pan = 0) {
    const s0 = Math.floor(t * SR);
    const len = Math.floor(dur * SR);
    const gl = gain * Math.min(1, 1 - pan);
    const gr = gain * Math.min(1, 1 + pan);
    for (let i = 0; i < len && s0 + i < n; i++) {
      if (s0 + i < 0) continue;
      const v = fn(i / SR, i / len);
      target[0][s0 + i] += v * gl;
      target[1][s0 + i] += v * gr;
    }
  }
  const tone = (m) => mtof(m + key);
  // エレピ（やわらかい FM）
  const keys = (t0, m, dur, g, pan = 0) => {
    const f = tone(m);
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
  // メロディの音色
  const LEADS = {
    // マリンバのような音
    mallet: (f) => (t) =>
      (Math.sin(TAU * f * t) +
        0.35 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 25) +
        0.15 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 5)) *
      Math.exp(-t * 2.6),
    // 鉄琴のような音（ゆったり）
    bell: (f) => (t) =>
      (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 3.01 * t) * Math.exp(-t * 4)) * Math.exp(-t * 1.6),
    // エレピのような音（やわらかい FM）
    epiano: (f) => (t) => {
      const idx = 1.6 * Math.exp(-t * 5);
      return (Math.sin(TAU * f * t + idx * Math.sin(TAU * f * t)) + 0.2 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 3)) * Math.exp(-t * 1.8);
    },
    // 弦をはじいたような音（倍音を少し足した、角のない音）
    pluck: (f) => (t) => {
      let v = 0;
      for (let h = 1; h <= 6; h++) v += (Math.sin(TAU * h * f * t) / h) * Math.exp(-t * (3 + h * 1.5));
      return v * 0.9;
    },
  };
  const lead = (t0, m, dur, g = 0.2) => {
    const f = tone(m);
    const voice = LEADS[style.lead](f);
    add(t0, Math.max(dur, 0.4) + 0.8, (t) => voice(t) * Math.min(1, t * 600), g, -0.1);
    add(t0 + BEAT * 0.75, 1.2, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 3.5), g * 0.18, 0.55);
  };
  const bass = (t0, m, dur, g = 0.3) => {
    const f = tone(m);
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
  const rim = (t0, g = 0.05) =>
    add(t0, 0.06, (t) => Math.sin(TAU * 1700 * t) * Math.exp(-t * 90) + rnd() * 0.3 * Math.exp(-t * 150), g, -0.2);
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
  const cymbal = (t0, g = 0.07) =>
    add(
      t0,
      2,
      (t) => {
        const x = rnd();
        const y = x - hp;
        hp = x * 0.5;
        return y * Math.exp(-t * 2.2) * Math.min(1, t * 80);
      },
      g,
      -0.2,
    );
  const pad = (t0, notes, dur, g = 0.03) => {
    for (const [i, m] of notes.entries()) {
      const f = tone(m);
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
  const chime = (t0, m, g, pan = 0) => {
    const f = tone(m);
    add(
      t0,
      2,
      (t) => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 2.2),
      g,
      pan,
    );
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

  // 本編
  const chordAt = (t) => style.chords[Math.floor(Math.max(0, t) / BAR) % 4];
  for (let b = 0; b * BAR < end - 0.01; b++) {
    const t = b * BAR;
    const [root, notes] = style.chords[b % 4];
    if (b < introBars) {
      pad(t, notes.map((m) => m + 12), BAR + 0.3, 0.045);
      notes.forEach((m, i) => keys(t + i * 0.09, m, BAR * 0.9, 0.09, i % 2 ? 0.3 : -0.3));
      continue;
    }
    pad(t, notes.map((m) => m + 12), BAR + 0.3, 0.022);
    const comp = style.drums === "drive" ? [0, 2, 3, 5, 6] : [0, 3, 4, 6];
    for (const s of comp) {
      notes.forEach((m, i) => keys(t + s * E8 + i * 0.006, m, E8 * (s === 4 ? 1.6 : 0.9), 0.042, i % 2 ? 0.3 : -0.3));
    }
    if (style.drums === "drive") {
      for (let i = 0; i < 8; i++) bass(t + i * E8, root + (i % 4 === 3 ? 12 : 0), E8 * 0.8, 0.26);
      for (let i = 0; i < 4; i++) kick(t + i * BEAT, 0.3);
      clap(t + BEAT, 0.11);
      clap(t + BEAT * 3, 0.11);
      for (let i = 0; i < 8; i++) shaker(t + i * E8 + E8 / 2, 0.05);
      if (b % 4 === 3) cymbal(t + BAR - 0.02, 0.025);
    } else if (style.drums === "pop") {
      bass(t, root, BEAT * 1.4);
      bass(t + BEAT * 1.5, root + 12, BEAT * 0.45, 0.18);
      bass(t + BEAT * 2, root + 7, BEAT * 1.4, 0.26);
      bass(t + BEAT * 3.5, root, BEAT * 0.45, 0.2);
      kick(t);
      kick(t + BEAT * 2.5, 0.22);
      clap(t + BEAT);
      clap(t + BEAT * 3);
      for (let i = 0; i < 16; i++) shaker(t + (i * E8) / 2, i % 4 === 2 ? 0.05 : 0.025);
    } else {
      bass(t, root, BEAT * 1.9, 0.28);
      bass(t + BEAT * 2, root + 7, BEAT * 1.9, 0.22);
      kick(t, 0.24);
      rim(t + BEAT * 2);
      rim(t + BEAT * 3.5, 0.03);
      for (let i = 0; i < 8; i++) shaker(t + i * E8, i % 2 ? 0.03 : 0.015);
    }
    const k = b - introBars;
    let p = t;
    for (const [m, len] of melody[Math.floor(k / 4) % 2][k % 4]) {
      if (m && p < end) lead(p, m, len * E8, style.lead === "pluck" ? 0.17 : 0.2);
      p += len * E8;
    }
  }
  if (introBars > 0) swell(Math.max(0, introBars * BAR - BAR), BAR);

  // 見どころの音（最後の画面のあとも消さない）
  target = outro;
  for (const { at, kind } of accents) {
    if (at >= end) continue;
    const notes = chordAt(at)[1];
    if (kind === "big") {
      cymbal(at, 0.08);
      kick(at, 0.3);
      [...notes, ...notes.map((m) => m + 12)].forEach((m, i) => chime(at + i * 0.045, m + 12, 0.05, i % 2 ? 0.5 : -0.5));
    } else if (kind === "toll") {
      // 低い鐘: 根音を低く長く鳴らし、うなる倍音を重ねる
      const root = chordAt(at)[0] + 12;
      add(
        at,
        3.5,
        (t) =>
          (Math.sin(TAU * tone(root) * t) +
            0.5 * Math.sin(TAU * tone(root) * 2.01 * t) * Math.exp(-t * 1.5) +
            0.3 * Math.sin(TAU * tone(root) * 3.02 * t) * Math.exp(-t * 2.5)) *
          Math.exp(-t * 1.1) *
          Math.min(1, t * 300),
        0.16,
      );
      kick(at, 0.2);
    } else {
      chime(at, notes[Math.floor(at * 7) % notes.length] + 24, 0.035, 0.3);
    }
  }
  // 最後の画面: 主和音でおさめる
  const [homeRoot, homeNotes] = style.home;
  bass(end, homeRoot, 3.8, 0.3);
  kick(end, 0.28);
  cymbal(end, 0.05);
  [homeRoot + 12, ...homeNotes].forEach((m, i) => keys(end + i * 0.05, m, 3.2, 0.05, i % 2 ? 0.35 : -0.35));
  pad(end, homeNotes.map((m) => m + 12), 4, 0.025);
  homeNotes.slice(1).forEach((m, i) => chime(end + 0.3 + i * 0.22, m + 24, 0.03, i % 2 ? 0.4 : -0.4));
  lead(end, homeNotes[2] + 12, 2, 0.16);

  // 仕上げ: 本編を最後の画面で消し、少しこもらせて柔らかく押さえ、最後の2秒でフェードアウト
  const out = [new Float32Array(n), new Float32Array(n)];
  // 最後の画面が短い（ショートの 1.5 秒など）ときは、和音を少し聴かせてから消す
  const fadeLength = Math.min(2, Math.max(0.6, total - end - 0.4));
  let peak = 0;
  for (let c = 0; c < 2; c++) {
    let f = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const cut = t < end ? 1 : Math.max(0, 1 - (t - end) / 0.25);
      const fade = t > total - fadeLength ? Math.max(0, (total - t) / fadeLength) : 1;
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
  const [out, total, end, style, seed] = process.argv.slice(2);
  if (!out || !total || !end) {
    console.error("使い方: node short-bgm.mjs <出力.wav> <長さ（秒）> <最後の画面が始まる秒> [曲調] [種]");
    process.exit(1);
  }
  writeFileSync(out, makeBgm({ total: Number(total), end: Number(end), style, seed }));
  console.log(`${out} を作りました`);
}
