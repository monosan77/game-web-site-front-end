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
  // 1拍の中の刻み（4: 4分音符まで / 2: 8分音符まで）。sixteenthBeats 拍までは 16分音符の形（タカタ・タタカ）も使う
  step: 4 | 2;
  sixteenthBeats: number;
  minNotes: number;
  maxNotes: number;
  // 1拍目の頭に必ず音を置く（どこから始まるか分かりやすい）
  anchor: boolean;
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

// 1拍分のリズムの形（拍の中の 16分音符の位置 0〜3）。でたらめな位置ではなく、
// 「タン」「タタ」「ンタ（裏拍）」「タカタ」「タタカ」のような、手拍子でまねしやすい形だけを組み合わせる
type Cell = readonly number[];
const REST: Cell = [];
const QUARTER: Cell = [0];
const EIGHTHS: Cell = [0, 2];
const OFFBEAT: Cell = [2];
const SIXTEENTHS: Cell[] = [
  [0, 1, 2],
  [0, 2, 3],
];

function pickCell(config: LevelConfig, beat: number, sixteenthsLeft: number, random: () => number): Cell {
  if (sixteenthsLeft > 0 && random() < 0.18) return SIXTEENTHS[Math.floor(random() * SIXTEENTHS.length)];
  const r = random();
  if (config.step === 4) return r < 0.7 || (beat === 0 && config.anchor) ? QUARTER : REST;
  if (beat === 0 && config.anchor) return r < 0.55 ? QUARTER : EIGHTHS;
  if (r < 0.35) return QUARTER;
  if (r < 0.65) return EIGHTHS;
  if (r < 0.8) return OFFBEAT;
  return REST;
}

// お手本のフレーズを作る。2つのパッドを使うレベルでは、必ず両方を入れる。前と同じフレーズは出さない
export function createPattern(level: number, previous: Note[] | null, random: () => number = Math.random): Note[] {
  const config = configFor(level);
  for (;;) {
    const notes: Note[] = [];
    let sixteenthsLeft = config.sixteenthBeats;
    for (let beat = 0; beat < SLOTS / 4; beat++) {
      const cell = pickCell(config, beat, sixteenthsLeft, random);
      if (cell.length >= 3) sixteenthsLeft--;
      // パッドは1拍の中ではそろえる（「ドンドン」「カッカッ」）。8分の2つは「ドンカッ」になることもある
      const pad = (config.pads === 2 && random() < 0.45 ? 1 : 0) as Pad;
      const mixed = config.pads === 2 && cell === EIGHTHS && random() < 0.35;
      cell.forEach((position, i) => {
        notes.push({ slot: beat * 4 + position, pad: mixed && i === 1 ? ((1 - pad) as Pad) : pad });
      });
    }
    if (notes.length < config.minNotes || notes.length > config.maxNotes) continue;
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
