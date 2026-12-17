// リズムゲームの楽器（Web Audio で合成する）。曲のファイルは使わず、ドラム・ベース・和音をその場で作る。
// 音は AudioContext の時刻を指定して鳴らす（先に予約しておくと、画面の重さに関係なくぴったりの時刻に鳴る）
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

export type Synth = {
  ctx: AudioContext;
  kick: (at: number, volume?: number) => void;
  snare: (at: number, volume?: number) => void;
  hat: (at: number, volume?: number) => void;
  // ドン（コンガを手のひらで打った音）とカッ（ウッドブロックを棒で打った音）
  don: (at: number, volume?: number) => void;
  ka: (at: number, volume?: number) => void;
  // メトロノーム（high は小節の頭）
  click: (at: number, high?: boolean) => void;
  bass: (frequency: number, at: number, duration: number, volume?: number) => void;
  chord: (frequencies: number[], at: number, duration: number, volume?: number) => void;
  lead: (frequency: number, at: number, duration: number, volume?: number) => void;
  // マリンバ（木の板をばちで打った音。高さのある打楽器）と、ベル（キラキラした金属の音）
  marimba: (frequency: number, at: number, volume?: number) => void;
  bell: (frequency: number, at: number, volume?: number) => void;
  // 予約した音も含めて、すべて止める（ゲームを作り直したとき・終わったとき）
  dispose: () => void;
};

// 音のもと（ほかのゲームの楽器も、これを組み合わせて作る）。音は master につなぐ
export type Voices = {
  // 波形の音（from から to へ高さが動く）
  tone: (type: OscillatorType, from: number, to: number, at: number, duration: number, volume: number) => void;
  // 雑音をフィルターに通した音（シャカシャカ・ジュー・カチッ）
  hiss: (
    at: number,
    duration: number,
    volume: number,
    filter: BiquadFilterType,
    frequency: number,
    q?: number,
    attack?: number,
  ) => void;
  // 打楽器の響き（モード）
  mode: (frequency: number, at: number, decay: number, volume: number, glide?: number, attack?: number) => void;
  // 雑音の音源（鳴らし続ける音に使う）
  noise: AudioBuffer;
};

export function createVoices(ctx: AudioContext, master: AudioNode): Voices {
  // シャカシャカした音のもとになる雑音（1秒分を作り回す）
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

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

  const hiss = (
    at: number,
    duration: number,
    volume: number,
    filter: BiquadFilterType,
    frequency: number,
    q = 1,
    attack = 0.004,
  ) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.value = frequency;
    biquad.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.setTargetAtTime(0, at + attack, duration / 4);
    gain.connect(master);
    source.connect(biquad).connect(gain);
    source.start(at, Math.random() * 0.5);
    source.stop(at + duration + 0.05);
  };

  // 打楽器の響き（モード）を1つ鳴らす。たたいた瞬間に立ち上がり、decay 秒ほどで自然に消える
  // （setTargetAtTime は本物の楽器と同じ指数の減り方）。glide があれば、少し高い音から本来の高さに落ちる
  const mode = (frequency: number, at: number, decay: number, volume: number, glide = 1, attack = 0.002) => {
    const oscillator = ctx.createOscillator();
    oscillator.frequency.setValueAtTime(frequency * glide, at);
    if (glide !== 1) oscillator.frequency.setTargetAtTime(frequency, at, 0.012);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.setTargetAtTime(0, at + attack, decay / 4);
    oscillator.connect(gain).connect(master);
    oscillator.start(at);
    oscillator.stop(at + attack + decay * 1.5);
  };

  return { tone, hiss, mode, noise };
}

export function createSynth(ctx: AudioContext): Synth {
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);
  const { tone, hiss, mode } = createVoices(ctx, master);

  // 効果音がオフなら鳴らさない（時刻は進むので、ゲームは画面で遊べる）
  const on = () => isSoundEnabled();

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
      // コンガのオープントーン。皮の響きは基音と、少し高い音（円い膜の響き）が重なる。
      // 基音は長く、高い響きほど早く消える。打った瞬間は皮が張って、少し高い音からすっと落ちる
      const f = 220;
      mode(f, at, 0.42, volume * 0.75, 1.06);
      mode(f * 1.5, at, 0.16, volume * 0.3, 1.04);
      mode(f * 2.03, at, 0.09, volume * 0.18);
      mode(f * 2.7, at, 0.05, volume * 0.1);
      // 手のひらが皮に当たる音（「パ」という短い音）と、胴の低い「ボン」
      hiss(at, 0.03, volume * 0.35, "bandpass", 1600, 0.8, 0.001);
      hiss(at, 0.06, volume * 0.4, "lowpass", 400, 1, 0.002);
    },
    ka: (at, volume = 0.5) => {
      if (!on()) return;
      // ウッドブロック。中が空洞の木の響き（はっきりした高さの音と、その約2.7倍の響き）がすぐ消える
      const f = 1180;
      mode(f, at, 0.09, volume * 0.55, 1, 0.001);
      mode(f * 2.71, at, 0.035, volume * 0.18, 1, 0.001);
      // 木の響きの膨らみ（狭い帯の雑音）と、棒が当たる「カチッ」
      hiss(at, 0.05, volume * 0.5, "bandpass", f, 12, 0.001);
      hiss(at, 0.008, volume * 0.3, "highpass", 4000, 0.7, 0.0005);
    },
    // メトロノームは電子音の「ピッ」にして、木の「コッ」（カッ）と聞き分けられるようにする
    click: (at, high = false) => on() && tone("sine", high ? 1760 : 880, high ? 1760 : 880, at, 0.05, 0.12),
    bass: (frequency, at, duration, volume = 0.16) =>
      on() && tone("triangle", frequency, frequency, at, duration, volume),
    chord: (frequencies, at, duration, volume = 0.035) => {
      if (!on()) return;
      for (const frequency of frequencies) tone("sine", frequency, frequency, at, duration, volume);
    },
    lead: (frequency, at, duration, volume = 0.06) =>
      on() && tone("square", frequency, frequency, at, duration, volume),
    marimba: (frequency, at, volume = 0.5) => {
      if (!on()) return;
      // マリンバの板は、基音と約4倍・約10倍の響きを持つ。低い音ほど長く響く
      const decay = Math.min(0.9, Math.max(0.25, 140 / frequency));
      mode(frequency, at, decay, volume * 0.7, 1, 0.002);
      mode(frequency * 3.93, at, decay * 0.25, volume * 0.18, 1, 0.001);
      mode(frequency * 9.9, at, decay * 0.08, volume * 0.05, 1, 0.001);
      // ばちが板に当たる「コン」
      hiss(at, 0.02, volume * 0.25, "bandpass", Math.min(6000, frequency * 2), 2, 0.0005);
    },
    bell: (frequency, at, volume = 0.08) => {
      if (!on()) return;
      // 金属の響き（基音と、整数倍からずれた高い響き）が長く残る
      mode(frequency, at, 0.9, volume, 1, 0.001);
      mode(frequency * 2.76, at, 0.35, volume * 0.35, 1, 0.001);
      mode(frequency * 5.4, at, 0.15, volume * 0.15, 1, 0.001);
    },
    dispose: () => {
      master.gain.cancelScheduledValues(0);
      master.gain.value = 0;
      master.disconnect();
    },
  };
}
