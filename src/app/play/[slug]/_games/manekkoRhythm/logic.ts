// まねっこリズムのルール（React に依存しない純粋関数）
import {
  BPM_FIRST,
  BPM_MAX,
  BPM_STEP,
  CLEAR_BONUS,
  EARS_ONLY_LEVEL,
  GREAT_POINTS,
  MAX_LEVEL,
  PERFECT_BONUS,
  PERFECT_POINTS,
  PHRASES_PER_LEVEL,
  SLOTS,
} from "@/app/play/[slug]/_games/manekkoRhythm/constants";
import type { Judgement } from "@/app/play/[slug]/_games/rhythm/clock";

// 1小節の中の位置（0〜15。16分音符）と、たたくパッド（0: ドン / 1: カッ）
export type Pad = 0 | 1;
export type Note = { slot: number; pad: Pad };

export type LevelConfig = {
  bpm: number;
  // 使うパッドの数
  pads: 1 | 2;
  // ノーツを置く間隔（4: 4分音符 / 2: 8分音符）。sixteenths 個までは 16分音符の位置にも置く
  step: 4 | 2;
  sixteenths: number;
  minNotes: number;
  maxNotes: number;
  // お手本のノーツを画面に残さない（音を聞いて覚える）
  earsOnly: boolean;
};

// phrase 番目（0から）のフレーズのレベル
export function levelFor(phrase: number): number {
  return Math.min(MAX_LEVEL, 1 + Math.floor(phrase / PHRASES_PER_LEVEL));
}

export function configFor(level: number): LevelConfig {
  const bpm = Math.min(BPM_MAX, BPM_FIRST + (level - 1) * BPM_STEP);
  const earsOnly = level >= EARS_ONLY_LEVEL;
  if (level === 1) return { bpm, pads: 1, step: 4, sixteenths: 0, minNotes: 2, maxNotes: 3, earsOnly };
  if (level === 2) return { bpm, pads: 1, step: 2, sixteenths: 0, minNotes: 3, maxNotes: 4, earsOnly };
  if (level === 3) return { bpm, pads: 2, step: 4, sixteenths: 0, minNotes: 3, maxNotes: 4, earsOnly };
  if (level <= 5) return { bpm, pads: 2, step: 2, sixteenths: 0, minNotes: 3, maxNotes: 5, earsOnly };
  if (level === 6) return { bpm, pads: 2, step: 2, sixteenths: 1, minNotes: 4, maxNotes: 6, earsOnly };
  if (level <= 8) return { bpm, pads: 2, step: 2, sixteenths: 2, minNotes: 4, maxNotes: 6, earsOnly };
  if (level <= 11) return { bpm, pads: 2, step: 2, sixteenths: 2, minNotes: 5, maxNotes: 7, earsOnly };
  return { bpm, pads: 2, step: 2, sixteenths: 3, minNotes: 5, maxNotes: 8, earsOnly };
}

const randomInt = (min: number, max: number, random: () => number) => min + Math.floor(random() * (max - min + 1));

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// お手本のフレーズを作る。2つのパッドを使うレベルでは、必ず両方を入れる。前と同じフレーズは出さない
export function createPattern(level: number, previous: Note[] | null, random: () => number = Math.random): Note[] {
  const config = configFor(level);
  for (;;) {
    const count = randomInt(config.minNotes, config.maxNotes, random);
    const onGrid = shuffle(
      Array.from({ length: SLOTS / config.step }, (_, i) => i * config.step),
      random,
    );
    const offGrid = shuffle(
      Array.from({ length: SLOTS }, (_, i) => i).filter((slot) => slot % config.step !== 0),
      random,
    );
    const sixteenths = Math.min(config.sixteenths, count - 1, randomInt(0, config.sixteenths, random));
    const slots = [...offGrid.slice(0, sixteenths), ...onGrid.slice(0, count - sixteenths)].sort((a, b) => a - b);
    const notes: Note[] = slots.map((slot) => ({
      slot,
      pad: (config.pads === 2 && random() < 0.5 ? 1 : 0) as Pad,
    }));
    if (config.pads === 2 && new Set(notes.map((note) => note.pad)).size < 2) continue;
    if (previous && samePattern(previous, notes)) continue;
    return notes;
  }
}

export function samePattern(a: Note[], b: Note[]): boolean {
  return a.length === b.length && a.every((note, i) => note.slot === b[i].slot && note.pad === b[i].pad);
}

// 1音の点
export function notePoints(judgement: Judgement, level: number): number {
  return (judgement === "perfect" ? PERFECT_POINTS : GREAT_POINTS) * level;
}

// まねできたフレーズのボーナス（全部 PERFECT ならさらに足す）
export function clearPoints(allPerfect: boolean, level: number): number {
  return (CLEAR_BONUS + (allPerfect ? PERFECT_BONUS : 0)) * level;
}
