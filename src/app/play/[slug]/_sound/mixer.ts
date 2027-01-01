// 効果音の仕上げ。すべての音を同じ残響と音量の調整に通し、合成音と録音素材を1つの空間で鳴っているように聞かせる
import { getAudioContext } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 音が響く場所。ゲームの題材に合わせて選ぶ
const SPACES = {
  // 小さな部屋・卓上。短く明るい
  room: { seconds: 0.4, brightness: 0.8, level: 1.5 },
  // 広間・舞台
  hall: { seconds: 1.3, brightness: 0.6, level: 1 },
  // 洞くつ・宇宙・神殿。長く暗い
  vast: { seconds: 2.6, brightness: 0.35, level: 0.9 },
  // 屋外。遠くで小さくはね返る
  outdoor: { seconds: 0.7, brightness: 0.25, level: 0.8 },
} as const;

export type Space = keyof typeof SPACES;

// 効果音全体の音量
const MASTER_VOLUME = 0.65;
// 音量の調整で受けとめる最大の大きさ。ふつうの大きさ（LIMIT_KNEE まで）の音はそのまま通す
const LIMIT_RANGE = 4;
const LIMIT_KNEE = 0.5;
const LIMIT_CEILING = 0.9;

type Mixer = { dry: AudioNode; spaces: Map<Space, AudioNode> };

const mixers = new WeakMap<AudioContext, Mixer>();

// 残響のもと。左右で違う雑音を減衰させ、広がりを出す。後ろほど高い音を減らして柔らかく消す
function reverbImpulse(ctx: AudioContext, space: Space): AudioBuffer {
  const { seconds, brightness, level } = SPACES[space];
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let smoothed = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      smoothed += (Math.random() * 2 - 1 - smoothed) * brightness * (1 - 0.75 * progress);
      data[i] = level * smoothed * (1 - progress) ** 3;
    }
  }
  return impulse;
}

// LIMIT_KNEE を超えた分をなめらかに丸め、LIMIT_CEILING に収める曲線
function limitCurve() {
  const curve = new Float32Array(8193);
  const room = LIMIT_CEILING - LIMIT_KNEE;
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * LIMIT_RANGE;
    const size = Math.abs(x);
    const limited = size <= LIMIT_KNEE ? size : LIMIT_KNEE + room * Math.tanh((size - LIMIT_KNEE) / room);
    curve[i] = Math.sign(x) * limited;
  }
  return curve;
}

function mixerOf(ctx: AudioContext): Mixer {
  let mixer = mixers.get(ctx);
  if (!mixer) {
    // 音が重なって大きくなりすぎた分だけを丸め、音割れを防ぐ。
    // DynamicsCompressor は動き始めに音を絞ってしまい、最初の効果音が小さくなるため使わない
    const input = ctx.createGain();
    input.gain.value = MASTER_VOLUME / LIMIT_RANGE;
    const limiter = ctx.createWaveShaper();
    limiter.curve = limitCurve();
    limiter.oversample = "2x";
    input.connect(limiter).connect(ctx.destination);

    mixer = { dry: input, spaces: new Map() };
    mixers.set(ctx, mixer);
  }
  return mixer;
}

function reverbOf(ctx: AudioContext, mixer: Mixer, space: Space): AudioNode {
  let entry = mixer.spaces.get(space);
  if (!entry) {
    const convolver = ctx.createConvolver();
    convolver.buffer = reverbImpulse(ctx, space);
    // 低い音の残響はこもって聞こえるため、残響には通さない
    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 250;
    highpass.connect(convolver).connect(mixer.dry);
    entry = highpass;
    mixer.spaces.set(space, entry);
  }
  return entry;
}

type ChannelOptions = {
  // 響く場所
  space?: Space;
  // 残響の量（0〜1）
  reverb?: number;
  // 左右の位置（-1 が左端、1 が右端）
  pan?: number;
};

export type Channel = { ctx: AudioContext; output: AudioNode; now: number };

// 効果音を1つ鳴らすための出口を作る。音がオフのとき・まだ操作していないときは null
export function openChannel({ space = "hall", reverb = 0.2, pan = 0 }: ChannelOptions = {}): Channel | null {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return null;
  const mixer = mixerOf(ctx);
  const output = ctx.createStereoPanner();
  output.pan.value = Math.max(-1, Math.min(1, pan));
  output.connect(mixer.dry);
  const send = ctx.createGain();
  send.gain.value = reverb;
  output.connect(send).connect(reverbOf(ctx, mixer, space));
  return { ctx, output, now: ctx.currentTime };
}

// BGM の出口。効果音と同じ残響・音割れ防止に通す。output の音量で、曲ごとに入れ替える。鳴らし終えたら close で外す
export function openMusicBus(ctx: AudioContext, space: Space, reverb: number) {
  const mixer = mixerOf(ctx);
  const output = ctx.createGain();
  const send = ctx.createGain();
  send.gain.value = reverb;
  output.connect(mixer.dry);
  output.connect(send).connect(reverbOf(ctx, mixer, space));
  return {
    output,
    close: () => {
      output.disconnect();
      send.disconnect();
    },
  };
}
