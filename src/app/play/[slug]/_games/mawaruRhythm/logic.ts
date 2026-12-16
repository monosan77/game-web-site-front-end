// まわるリズムのルール（React に依存しない純粋関数）
import {
  BARS_PER_LEVEL,
  BPM_FIRST,
  BPM_MAX,
  BPM_STEP,
  COMBO_STEP,
  GREAT_POINTS,
  MAX_LEVEL,
  MULTIPLIER_MAX,
  MULTIPLIER_STEP,
  PERFECT_POINTS,
} from "@/app/play/[slug]/_games/mawaruRhythm/constants";
import type { Judgement } from "@/app/play/[slug]/_games/rhythm/clock";
import { createCellPattern, type Note, type PatternConfig } from "@/app/play/[slug]/_games/rhythm/pattern";

export type LevelConfig = PatternConfig & { bpm: number };

// bar 番目（0から。カウントの周は数えない）の周のレベル
export function levelFor(bar: number): number {
  return Math.min(MAX_LEVEL, 1 + Math.floor(bar / BARS_PER_LEVEL));
}

// レベルごとの印の数・細かさ・速さ。止まらずに次々来るので、まねっこリズムより少し多めに置く
export function configFor(level: number): LevelConfig {
  const bpm = Math.min(BPM_MAX, BPM_FIRST + (level - 1) * BPM_STEP);
  const anchor = level < 12;
  const base = { bpm, anchor };
  if (level === 1) return { ...base, pads: 1, step: 4, sixteenthBeats: 0, minNotes: 2, maxNotes: 4 };
  if (level === 2) return { ...base, pads: 2, step: 4, sixteenthBeats: 0, minNotes: 3, maxNotes: 4 };
  if (level === 3) return { ...base, pads: 2, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 5 };
  if (level <= 5) return { ...base, pads: 2, step: 2, sixteenthBeats: 0, minNotes: 4, maxNotes: 6 };
  if (level <= 8) return { ...base, pads: 2, step: 2, sixteenthBeats: 1, minNotes: 4, maxNotes: 7 };
  if (level <= 11) return { ...base, pads: 2, step: 2, sixteenthBeats: 1, minNotes: 5, maxNotes: 8 };
  return { ...base, pads: 2, step: 2, sixteenthBeats: 2, minNotes: 6, maxNotes: 9 };
}

export function createPattern(level: number, previous: Note[] | null, random: () => number = Math.random): Note[] {
  return createCellPattern(configFor(level), previous, random);
}

// コンボ倍率（1.0〜2.0。0.1 刻み）
export function multiplierFor(combo: number): number {
  return Math.min(MULTIPLIER_MAX, 1 + Math.floor(combo / COMBO_STEP) * MULTIPLIER_STEP);
}

// 1音の点（combo はこの音を入れたあとのコンボ数）
export function notePoints(judgement: Judgement, level: number, combo: number): number {
  const base = judgement === "perfect" ? PERFECT_POINTS : GREAT_POINTS;
  return Math.round(base * level * multiplierFor(combo));
}
