// 効果音用の楽器のもと。本物の響き方（倍音ごとに消える速さが違う・打った瞬間の音がある）をまねて合成する。
// どのゲームも同じ音に聞こえないよう、各ゲームの sounds.ts で、これを題材に合う音色に仕立てて使う
import type { Channel } from "@/app/play/[slug]/_sound/mixer";

export type Note = { frequency: number; delay?: number; volume: number };

// 音の高さをわずかにずらし、毎回まったく同じ音にならないようにする
const humanize = () => 1 + (Math.random() - 0.5) * 0.006;

// たたいた響きを1つ鳴らす。すぐ立ち上がり、decay 秒ほどで自然に消える
function partial({ ctx, output }: Channel, frequency: number, at: number, decay: number, volume: number) {
  if (frequency > ctx.sampleRate / 2.2) return;
  const oscillator = ctx.createOscillator();
  oscillator.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.002);
  gain.gain.setTargetAtTime(0, at + 0.002, decay / 4);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + decay * 1.6);
}

// 打楽器の響き方。[基音の何倍の高さか, 大きさ, 消えるまでの秒数] を並べる。整数倍からずれるほど金属・ガラスらしくなる
export type Partials = readonly (readonly [ratio: number, level: number, decay: number])[];

// 物をたたいた響き（鐘・ガラス・鉄の管・ビブラフォン・太鼓の皮など）。材質は partials で決める
export function strike(channel: Channel, { frequency, delay = 0, volume }: Note, partials: Partials) {
  const f = frequency * humanize();
  for (const [ratio, level, decay] of partials) {
    partial(channel, f * ratio, channel.now + delay, decay, volume * level);
  }
}

const pluckBuffers = new Map<string, AudioBuffer>();

type PluckOptions = Note & {
  // 消えるまでの秒数
  decay: number;
  // 弦の明るさ（0〜1）。小さいほど丸い（ナイロン弦）、大きいほど鋭い（鉄弦・三味線）
  brightness: number;
  // はじいた瞬間の高さのずれ（1.03 なら少し高い音から落ちる）
  bend?: number;
};

// 弦をはじいた音（琴・ギター・三味線・ハープ・チェンバロ）。短い雑音を弦の長さだけ遅らせて繰り返し、少しずつ丸める
export function pluck(
  { ctx, output, now }: Channel,
  { frequency, delay = 0, volume, decay, brightness, bend = 1 }: PluckOptions,
) {
  const rate = ctx.sampleRate;
  const period = Math.max(2, Math.round(rate / frequency - 0.5));
  const key = [rate, period, decay, brightness].join("/");
  let buffer = pluckBuffers.get(key);
  if (!buffer) {
    const length = Math.floor(rate * Math.min(decay * 1.1, 2.5));
    buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    let smoothed = 0;
    for (let i = 0; i < period; i++) {
      smoothed += (Math.random() * 2 - 1 - smoothed) * (0.15 + brightness * 0.85);
      data[i] = smoothed;
    }
    const mean = data.subarray(0, period).reduce((sum, v) => sum + v, 0) / period;
    let peak = 0.001;
    for (let i = 0; i < period; i++) {
      data[i] -= mean;
      peak = Math.max(peak, Math.abs(data[i]));
    }
    for (let i = 0; i < period; i++) data[i] /= peak;
    const loss = 10 ** ((-3 * period) / rate / decay);
    for (let i = period; i < length; i++) {
      data[i] = loss * 0.5 * (data[i - period] + data[Math.max(0, i - period - 1)]);
    }
    const fade = Math.floor(length * 0.1);
    for (let i = 0; i < fade; i++) data[length - 1 - i] *= i / fade;
    pluckBuffers.set(key, buffer);
  }
  const at = now + delay;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const tuned = (frequency * (period + 0.5) * humanize()) / rate;
  source.playbackRate.setValueAtTime(tuned * bend, at);
  if (bend !== 1) source.playbackRate.setTargetAtTime(tuned, at, 0.04);
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(output);
  source.start(at);
}

type FmOptions = Note & {
  // 揺らす側の高さ（基音の何倍か）。整数なら電子ピアノ、半端な数なら金属やベル
  ratio: number;
  // 揺らす深さ。大きいほど明るくとがった音で始まり、すぐ丸くなる
  index: number;
  decay: number;
  attack?: number;
};

// 電子ピアノ・電子チャイムの音（FM 合成）
export function fm(
  { ctx, output, now }: Channel,
  { frequency, delay = 0, volume, ratio, index, decay, attack = 0.003 }: FmOptions,
) {
  const at = now + delay;
  const f = frequency * humanize();
  const carrier = ctx.createOscillator();
  carrier.frequency.value = f;
  const modulator = ctx.createOscillator();
  modulator.frequency.value = f * ratio;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(f * index, at);
  depth.gain.setTargetAtTime(f * index * 0.08, at, decay / 8);
  modulator.connect(depth).connect(carrier.frequency);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.setTargetAtTime(0, at + attack, decay / 4);
  carrier.connect(gain).connect(output);
  for (const oscillator of [carrier, modulator]) {
    oscillator.start(at);
    oscillator.stop(at + attack + decay * 1.6);
  }
}

type ToneOptions = Note & {
  type: OscillatorType;
  duration: number;
  // 終わりの高さ（なければ同じ高さのまま）
  to?: number;
  attack?: number;
  release?: number;
  // 明るさ（基音の何倍までの響きを残すか）。cutoffTo があれば、鳴っている間に動く
  cutoff?: number;
  cutoffTo?: number;
  q?: number;
  // わずかに高さをずらして重ねる音（セント）。厚みが出る
  detune?: readonly number[];
  // 音の揺れ（1秒の回数と、深さのセント）
  vibrato?: readonly [rate: number, cents: number];
};

// 伸びる音（オルガン・弦・笛・シンセ・警笛）
export function tone({ ctx, output, now }: Channel, options: ToneOptions) {
  const { frequency, delay = 0, volume, type, duration, to, cutoffTo, vibrato } = options;
  const { attack = 0.01, release = 0.08, cutoff = 8, q = 0.7, detune = [0] } = options;
  const at = now + delay;
  const end = at + duration;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = q;
  const limit = ctx.sampleRate / 2.2;
  filter.frequency.setValueAtTime(Math.min(limit, frequency * cutoff), at);
  if (cutoffTo) filter.frequency.exponentialRampToValueAtTime(Math.min(limit, frequency * cutoffTo), end);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, duration));
  gain.gain.setValueAtTime(volume, end);
  gain.gain.setTargetAtTime(0, end, release / 3);
  filter.connect(gain).connect(output);
  const stop = end + release * 2;
  const oscillators = detune.map((cents) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, end);
    oscillator.detune.value = cents;
    oscillator.connect(filter);
    oscillator.start(at);
    oscillator.stop(stop);
    return oscillator;
  });
  if (vibrato) {
    const wobble = ctx.createOscillator();
    wobble.frequency.value = vibrato[0];
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(vibrato[1], at + Math.min(0.15, duration));
    wobble.connect(depth);
    for (const oscillator of oscillators) depth.connect(oscillator.detune);
    wobble.start(at);
    wobble.stop(stop);
  }
}

// 母音の響き（口の形で強まる高さ）
const VOWELS = { a: [800, 1250], i: [300, 2400], u: [350, 900], e: [500, 1900], o: [480, 850] } as const;

type VoiceOptions = Note & {
  to: number;
  duration: number;
  from: keyof typeof VOWELS;
  into: keyof typeof VOWELS;
};

// 生き物の声のような音。母音が from から into へ動く（「ぷに」「きゅっ」「わあ」）
export function voice(
  { ctx, output, now }: Channel,
  { frequency, to, delay = 0, volume, duration, from, into }: VoiceOptions,
) {
  const at = now + delay;
  const f = frequency * humanize();
  const oscillator = ctx.createOscillator();
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(f, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.015);
  gain.gain.setTargetAtTime(0, at + duration * 0.7, duration * 0.12);
  VOWELS[from].forEach((start, i) => {
    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.Q.value = 5;
    formant.frequency.setValueAtTime(start, at);
    formant.frequency.exponentialRampToValueAtTime(VOWELS[into][i], at + duration);
    oscillator.connect(formant).connect(gain);
  });
  gain.connect(output);
  oscillator.start(at);
  oscillator.stop(at + duration * 1.6);
}

// マリンバ（丸く温かい木の音）
export function marimba(channel: Channel, { frequency, delay = 0, volume }: Note) {
  const f = frequency * humanize();
  const at = channel.now + delay;
  const decay = Math.min(0.9, Math.max(0.25, 160 / f));
  partial(channel, f, at, decay, volume);
  partial(channel, f * 3.93, at, decay * 0.25, volume * 0.25);
  partial(channel, f * 9.9, at, decay * 0.08, volume * 0.08);
}

// 木を軽くたたいた「コッ」。短く、音の高さが分かる程度に響く
export function woodblock(channel: Channel, { frequency, delay = 0, volume }: Note) {
  const at = channel.now + delay;
  partial(channel, frequency, at, 0.09, volume);
  partial(channel, frequency * 2.71, at, 0.035, volume * 0.3);
}

// 丸い「ポッ」。高さが下から上へすべる（泡・水滴・はじける玉）
export function pop(channel: Channel, { frequency, delay = 0, volume }: Note) {
  const f = frequency * humanize();
  glide(channel, { from: f * 0.6, to: f * 1.3, duration: 0.07, volume, delay });
}

// 金管ふうの和音の1音（ファンファーレ用）。少しずらした2つの波形を、明るさが動くフィルターに通す
export function brass(channel: Channel, { frequency, delay = 0, volume, duration }: Note & { duration: number }) {
  const { ctx, output, now } = channel;
  const at = now + delay;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(frequency * 1.2, at);
  filter.frequency.linearRampToValueAtTime(frequency * 5, at + 0.05);
  filter.frequency.setTargetAtTime(frequency * 2, at + 0.05, duration / 2);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.025);
  gain.gain.setTargetAtTime(volume * 0.7, at + 0.025, 0.1);
  gain.gain.setTargetAtTime(0, at + duration, 0.08);
  filter.connect(gain).connect(output);
  for (const detune of [-6, 6]) {
    const oscillator = ctx.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    oscillator.connect(filter);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.5);
  }
}

// 高さがすべる音（低い「ドン」、落ちていく「ヒュー」など）
export function glide(
  { ctx, output, now }: Channel,
  {
    from,
    to,
    duration,
    volume,
    delay = 0,
  }: { from: number; to: number; duration: number; volume: number; delay?: number },
) {
  const at = now + delay;
  const oscillator = ctx.createOscillator();
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.004);
  gain.gain.setTargetAtTime(0, at + duration * 0.3, duration * 0.2);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + duration * 1.6);
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseOf(ctx: AudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

type SweepOptions = {
  filter: BiquadFilterType;
  // フィルターの高さを from から to へ動かす（風切り音は上へ、爆発は下へ）
  from: number;
  to: number;
  duration: number;
  volume: number;
  attack?: number;
  q?: number;
  delay?: number;
};

// 明るさが動く雑音（風切り音・爆発のとどろき）
export function sweep(
  { ctx, output, now }: Channel,
  { filter, from, to, duration, volume, attack = 0.004, q = 1, delay = 0 }: SweepOptions,
) {
  const at = now + delay;
  const source = ctx.createBufferSource();
  source.buffer = noiseOf(ctx);
  source.loop = true;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.Q.value = q;
  biquad.frequency.setValueAtTime(from, at);
  biquad.frequency.exponentialRampToValueAtTime(to, at + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.setTargetAtTime(0, at + attack, (duration - attack) / 4);
  source.connect(biquad).connect(gain).connect(output);
  source.start(at, Math.random());
  source.stop(at + duration * 1.5);
}
