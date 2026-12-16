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
} from "@/app/play/[slug]/_games/manekkoRhythm/constants";
import type { Judgement } from "@/app/play/[slug]/_games/rhythm/clock";
import { createCellPattern, type Note, type PatternConfig } from "@/app/play/[slug]/_games/rhythm/pattern";

export type { Note, Pad } from "@/app/play/[slug]/_games/rhythm/pattern";

export type LevelConfig = PatternConfig & {
  bpm: number;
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
  const anchor = level < 12;
  const base = { bpm, earsOnly, anchor };
  if (level === 1) return { ...base, pads: 1, step: 4, sixteenthBeats: 0, minNotes: 2, maxNotes: 3 };
  if (level === 2) return { ...base, pads: 1, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 4 };
  if (level === 3) return { ...base, pads: 2, step: 4, sixteenthBeats: 0, minNotes: 3, maxNotes: 4 };
  if (level <= 5) return { ...base, pads: 2, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 5 };
  if (level <= 8) return { ...base, pads: 2, step: 2, sixteenthBeats: 1, minNotes: 4, maxNotes: 6 };
  if (level <= 11) return { ...base, pads: 2, step: 2, sixteenthBeats: 1, minNotes: 5, maxNotes: 7 };
  return { ...base, pads: 2, step: 2, sixteenthBeats: 2, minNotes: 5, maxNotes: 8 };
}

// お手本のフレーズを作る。2つのパッドを使うレベルでは、必ず両方を入れる。前と同じフレーズは出さない
export function createPattern(level: number, previous: Note[] | null, random: () => number = Math.random): Note[] {
  return createCellPattern(configFor(level), previous, random);
}

// 1音の点
export function notePoints(judgement: Judgement, level: number): number {
  return (judgement === "perfect" ? PERFECT_POINTS : GREAT_POINTS) * level;
}

// まねできたフレーズのボーナス（全部 PERFECT ならさらに足す）
export function clearPoints(allPerfect: boolean, level: number): number {
  return (CLEAR_BONUS + (allPerfect ? PERFECT_BONUS : 0)) * level;
}
