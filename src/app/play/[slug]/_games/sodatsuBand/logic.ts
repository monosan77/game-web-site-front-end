// そだつバンドのルール（React に依存しない純粋関数）
import {
  EMPTY_DROP,
  GREAT_GROW,
  GREAT_POINTS,
  GROW_POINTS,
  MAX_STAGE,
  MISS_DROP,
  PERFECT_GROW,
  PERFECT_POINTS,
  SECTIONS,
  SONG_BARS,
} from "@/app/play/[slug]/_games/sodatsuBand/constants";
import type { Judgement } from "@/app/play/[slug]/_games/rhythm/clock";
import { createCellPattern, type PatternConfig } from "@/app/play/[slug]/_games/rhythm/pattern";

// 1小節の中の位置（0〜15）と、たたくパッド（0: 低 / 1: 中 / 2: 高）
export type Lane = 0 | 1 | 2;
export type LaneNote = { slot: number; lane: Lane };

export function sectionAt(bar: number): (typeof SECTIONS)[number] {
  return SECTIONS.find((section) => bar >= section.from && bar < section.to) ?? SECTIONS[SECTIONS.length - 1];
}

// 曲の部分ごとの音の数・細かさ
const SECTION_CONFIGS: Record<(typeof SECTIONS)[number]["name"], PatternConfig> = {
  イントロ: { pads: 1, step: 4, sixteenthBeats: 0, minNotes: 2, maxNotes: 3, anchor: true },
  Aメロ: { pads: 1, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 4, anchor: true },
  Bメロ: { pads: 1, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 5, anchor: true },
  サビ: { pads: 1, step: 2, sixteenthBeats: 1, minNotes: 4, maxNotes: 6, anchor: true },
  ラストサビ: { pads: 1, step: 2, sixteenthBeats: 1, minNotes: 5, maxNotes: 7, anchor: true },
  エンディング: { pads: 1, step: 4, sixteenthBeats: 0, minNotes: 2, maxNotes: 3, anchor: true },
};

export function configForBar(bar: number): PatternConfig {
  return SECTION_CONFIGS[sectionAt(bar).name];
}

// メロディーの上がり下がり: 前の音から、となり（上 4割・下 4割）か同じパッド（2割）へ動く。端では折り返す
function nextLane(previous: Lane, random: () => number): Lane {
  const r = random();
  const lane = previous + (r < 0.4 ? 1 : r < 0.8 ? -1 : 0);
  return (lane < 0 || lane > 2 ? 1 : lane) as Lane;
}

function withLanes(slots: number[], start: Lane, random: () => number): LaneNote[] {
  let lane = start;
  return slots.map((slot, i) => {
    if (i > 0) lane = nextLane(lane, random);
    return { slot, lane };
  });
}

// 1曲ぶんの譜面。4小節ずつのまとまりで、1小節目と3小節目は同じフレーズにする（くり返しで覚えやすく、曲らしくなる）。
// 最後の小節は1拍目だけ（低い音で「ジャン」と終わる）
export function createSongNotes(random: () => number = Math.random): LaneNote[][] {
  const bars: LaneNote[][] = [];
  for (let group = 0; group < SONG_BARS; group += 4) {
    const phrases: LaneNote[][] = [];
    for (let i = 0; i < 4 && group + i < SONG_BARS; i++) {
      const bar = group + i;
      if (bar === SONG_BARS - 1) {
        phrases.push([{ slot: 0, lane: 0 }]);
        continue;
      }
      if (i === 2) {
        phrases.push(phrases[0].map((note) => ({ ...note })));
        continue;
      }
      const config = configForBar(bar);
      const previous = phrases[phrases.length - 1] ?? bars[bars.length - 1] ?? null;
      const slots = createCellPattern(config, null, random).map((note) => note.slot);
      const start = (previous ? previous[previous.length - 1].lane : 1) as Lane;
      phrases.push(withLanes(slots, start, random));
    }
    bars.push(...phrases);
  }
  return bars;
}

// 段階とそだちゲージ
export type Growth = { stage: number; gauge: number };

export function grow(growth: Growth, judgement: Judgement): Growth {
  const gauge = growth.gauge + (judgement === "perfect" ? PERFECT_GROW : GREAT_GROW);
  if (gauge < GROW_POINTS) return { ...growth, gauge };
  if (growth.stage >= MAX_STAGE) return { stage: MAX_STAGE, gauge: GROW_POINTS };
  return { stage: growth.stage + 1, gauge: 0 };
}

// 逃した（miss: true）・音のないところをたたいた（miss: false）
export function shrink(growth: Growth, miss: boolean): Growth {
  const gauge = growth.gauge - (miss ? MISS_DROP : EMPTY_DROP);
  if (gauge >= 0) return { ...growth, gauge };
  if (growth.stage <= 1) return { stage: 1, gauge: 0 };
  return { stage: growth.stage - 1, gauge: GROW_POINTS / 2 };
}

export function notePoints(judgement: Judgement, stage: number): number {
  return (judgement === "perfect" ? PERFECT_POINTS : GREAT_POINTS) * stage;
}

// 理論上の最高点（全部 PERFECT で、ずっと最高の段階だったとき）。max_score の目安
export function maxScore(): number {
  let notes = 0;
  for (let bar = 0; bar < SONG_BARS; bar++) notes += bar === SONG_BARS - 1 ? 1 : configForBar(bar).maxNotes;
  return notes * PERFECT_POINTS * MAX_STAGE;
}
