// 録音素材（public/sounds/<ゲーム名>/）の読み込みと再生。素材の出どころは public/sounds/README.md。
// 同じ素材をほかのゲームと使いまわさないよう、フォルダをゲームごとに分ける。
// 読み込みが終わる前や失敗したときは鳴らないので、音の芯は合成音（instruments.ts）でも作っておく
import type { Channel } from "@/app/play/[slug]/_sound/mixer";

const buffers = new Map<string, AudioBuffer>();

async function loadFile(path: string) {
  try {
    const response = await fetch(`/sounds/${path}.wav`);
    if (!response.ok) return;
    // 操作の前でも用意できるよう、鳴らすための AudioContext とは別のもので読み解く
    const decoder = new OfflineAudioContext(1, 1, 44100);
    buffers.set(path, await decoder.decodeAudioData(await response.arrayBuffer()));
  } catch {
    // 素材がなくても、合成音だけで鳴る
  }
}

type SampleOptions = { volume: number; rate?: number; delay?: number };

// そのゲームの素材を読み込み、鳴らす関数を返す。sounds.ts の先頭で1回呼ぶ（ゲームのコードが読み込まれたときに始まる）。
// counts は「素材の名前: 用意した数」。同じ名前の素材が複数あれば、鳴らすたびに選んで機械的な繰り返しを避ける
export function createSampler<Name extends string>(game: string, counts: Record<Name, number>) {
  if (typeof window !== "undefined") {
    for (const name of Object.keys(counts) as Name[]) {
      for (let i = 1; i <= counts[name]; i++) void loadFile(`${game}/${name}-${i}`);
    }
  }
  // rate は再生の速さ（大きいほど高く短い音）。毎回わずかに変える
  return ({ ctx, output, now }: Channel, name: Name, { volume, rate = 1, delay = 0 }: SampleOptions) => {
    const buffer = buffers.get(`${game}/${name}-${Math.floor(Math.random() * counts[name]) + 1}`);
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    const gain = ctx.createGain();
    gain.gain.value = volume * (0.88 + Math.random() * 0.24);
    source.connect(gain).connect(output);
    source.start(now + delay);
  };
}
