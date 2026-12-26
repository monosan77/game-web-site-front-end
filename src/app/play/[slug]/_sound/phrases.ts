// 音を並べる道具と、どのゲームでも同じでよい一般的な音（秒読み・できない操作）。
// クリア・ゲームオーバー・得点など、よく鳴る音やそのゲームらしい音はここに足さず、各ゲームの sounds.ts で作る
import { marimba, woodblock, type Note } from "@/app/play/[slug]/_sound/instruments";
import type { Channel } from "@/app/play/[slug]/_sound/mixer";

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 音名（"A4"・"Eb5"・"F#3" など）を空白で並べた文字列を、周波数の配列に直す
export function notes(names: string): number[] {
  return names.split(" ").map((name) => {
    const accidental = name.includes("#") ? 1 : name.includes("b") ? -1 : 0;
    const semitone = SEMITONES[name[0]] + accidental + (Number(name.at(-1)) - 4) * 12;
    return 440 * 2 ** ((semitone - 9) / 12);
  });
}

type Instrument = (channel: Channel, note: Note) => void;

// 音を step 秒おきに順に鳴らす（step が 0 なら和音）
export function run(
  channel: Channel,
  instrument: Instrument,
  frequencies: number[],
  { step, volume, delay = 0 }: { step: number; volume: number; delay?: number },
) {
  frequencies.forEach((frequency, i) => instrument(channel, { frequency, delay: delay + i * step, volume }));
}

// 残り時間の秒読み。high は最後の1回や始まりの合図
export function countdown(channel: Channel, high = false) {
  woodblock(channel, { frequency: high ? 1567.98 : 1046.5, volume: high ? 0.24 : 0.18 });
}

// できない操作の「ブッ」。耳に刺さらないよう、低くこもった音にする
export function refuse(channel: Channel, volume = 1) {
  marimba(channel, { frequency: 146.83, volume: 0.19 * volume });
  marimba(channel, { frequency: 138.59, delay: 0.09, volume: 0.19 * volume });
}
