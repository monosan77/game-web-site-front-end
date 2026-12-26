// プレイ画面で音を鳴らすための共通の AudioContext（ゲーム・ツール共通）。
// ブラウザは操作なしに音を鳴らせないため、ボタンを押したときなどに primeAudio() を呼んでおく

let context: AudioContext | null = null;

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

// iPhone（Safari 17 以降）での音の扱い。
// - effect（効果音）: "ambient"。ほかのアプリの音楽を止めずに混ぜて鳴らす。マナーモード中は鳴らない
// - alarm（タイマーのアラーム）: "playback"。マナーモード中でも鳴らす。代わりに、ほかのアプリの音楽は止まる
export type AudioKind = "effect" | "alarm";

export function primeAudio(kind: AudioKind = "effect"): AudioContext | null {
  try {
    const session = (navigator as AudioSessionNavigator).audioSession;
    if (session) session.type = kind === "alarm" ? "playback" : "ambient";
    context ??= new AudioContext();
    void context.resume();
    return context;
  } catch {
    // 音を鳴らせない環境では、画面の表示だけで知らせる
    return null;
  }
}

export function getAudioContext(): AudioContext | null {
  return context;
}

type ToneOptions = {
  frequency: number;
  // 鳴らし始め（AudioContext の時刻。秒）
  at: number;
  duration: number;
  volume?: number;
  type?: OscillatorType;
};

// 単純な電子音を1つ鳴らす（予約する）。タイマーのアラーム用。ゲーム・ツールの効果音は instruments.ts・phrases.ts・samples.ts で作る。
// 止めたいときのために、作った発振器を返す
export function playTone(ctx: AudioContext, { frequency, at, duration, volume = 0.2, type = "square" }: ToneOptions) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
  return oscillator;
}
