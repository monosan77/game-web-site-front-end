// リズムゲームの楽器（Web Audio で合成する）。曲のファイルは使わず、ドラム・ベース・和音をその場で作る。
// 音は AudioContext の時刻を指定して鳴らす（先に予約しておくと、画面の重さに関係なくぴったりの時刻に鳴る）
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

export type Synth = {
  ctx: AudioContext;
  kick: (at: number, volume?: number) => void;
  snare: (at: number, volume?: number) => void;
  hat: (at: number, volume?: number) => void;
  // ドン（低い太鼓）とカッ（ふちを叩く高い音）
  don: (at: number, volume?: number) => void;
  ka: (at: number, volume?: number) => void;
  // メトロノーム（high は小節の頭）
  click: (at: number, high?: boolean) => void;
  bass: (frequency: number, at: number, duration: number, volume?: number) => void;
  chord: (frequencies: number[], at: number, duration: number, volume?: number) => void;
  lead: (frequency: number, at: number, duration: number, volume?: number) => void;
  // 予約した音も含めて、すべて止める（ゲームを作り直したとき・終わったとき）
  dispose: () => void;
};

export function createSynth(ctx: AudioContext): Synth {
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);

  // シャカシャカした音のもとになる雑音（1秒分を作り回す）
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // 効果音がオフなら鳴らさない（時刻は進むので、ゲームは画面で遊べる）
  const on = () => isSoundEnabled();

  const envelope = (at: number, volume: number, duration: number) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(master);
    return gain;
  };

  const tone = (type: OscillatorType, from: number, to: number, at: number, duration: number, volume: number) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + duration * 0.8);
    oscillator.connect(envelope(at, volume, duration));
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  };

  const hiss = (at: number, duration: number, volume: number, filter: BiquadFilterType, frequency: number) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.value = frequency;
    source.connect(biquad).connect(envelope(at, volume, duration));
    source.start(at, Math.random() * 0.5);
    source.stop(at + duration + 0.02);
  };

  return {
    ctx,
    kick: (at, volume = 0.55) => on() && tone("sine", 150, 45, at, 0.22, volume),
    snare: (at, volume = 0.22) => {
      if (!on()) return;
      hiss(at, 0.14, volume, "highpass", 1200);
      tone("triangle", 220, 180, at, 0.08, volume * 0.6);
    },
    hat: (at, volume = 0.08) => on() && hiss(at, 0.035, volume, "highpass", 7000),
    don: (at, volume = 0.6) => {
      if (!on()) return;
      // スマホのスピーカーは 300Hz より下がほとんど出ないので、低い胴鳴りだけでなく
      // 真ん中の高さの「ドン」と、皮を叩いた「バン」という出だしを重ねて、どこで聞いても分かるようにする
      tone("sine", 260, 130, at, 0.32, volume * 0.8);
      tone("triangle", 520, 330, at, 0.2, volume * 0.6);
      hiss(at, 0.05, volume * 0.7, "lowpass", 1800);
    },
    ka: (at, volume = 0.3) => {
      if (!on()) return;
      tone("square", 1900, 1700, at, 0.035, volume * 0.5);
      hiss(at, 0.03, volume, "bandpass", 3200);
    },
    click: (at, high = false) => on() && tone("square", high ? 1600 : 1100, high ? 1600 : 1100, at, 0.03, 0.08),
    bass: (frequency, at, duration, volume = 0.16) =>
      on() && tone("triangle", frequency, frequency, at, duration, volume),
    chord: (frequencies, at, duration, volume = 0.035) => {
      if (!on()) return;
      for (const frequency of frequencies) tone("sine", frequency, frequency, at, duration, volume);
    },
    lead: (frequency, at, duration, volume = 0.06) =>
      on() && tone("square", frequency, frequency, at, duration, volume),
    dispose: () => {
      master.gain.cancelScheduledValues(0);
      master.gain.value = 0;
      master.disconnect();
    },
  };
}
