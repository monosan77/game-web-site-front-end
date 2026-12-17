// おりょうりリズムのルール（React に依存しない純粋関数）
import {
  BPM_MAX,
  BPM_START,
  BPM_STEP,
  FAILED_RATING,
  GREAT_POINTS,
  MASH_TAP_POINTS,
  PERFECT_POINTS,
  RATINGS,
} from "@/app/play/[slug]/_games/oryouriRhythm/constants";
import type { Judgement } from "@/app/play/[slug]/_games/rhythm/clock";
import { createCellPattern, type PatternConfig } from "@/app/play/[slug]/_games/rhythm/pattern";

// 作業の種類。cut: 切る（タップ） / mix: 混ぜる（連打） / fry: 焼く（長押し） / plate: 盛りつける（タップ）
export type StepKind = "cut" | "mix" | "fry" | "plate";

// 1小節の中の音（slot・end は 16分音符の位置 0〜16）
export type CookNote =
  | { kind: "tap"; slot: number }
  | { kind: "hold"; slot: number; end: number }
  | { kind: "mash"; slot: number; end: number; target: number };

export type Recipe = { name: string; icon: RecipeIcon; steps: StepKind[] };
export type RecipeIcon = "salad" | "egg" | "soup" | "pizza" | "sandwich" | "cake";

// 料理（どれも最後は盛りつけ）
export const RECIPES: Recipe[] = [
  { name: "サラダ", icon: "salad", steps: ["cut", "cut", "mix", "plate"] },
  { name: "目玉焼き", icon: "egg", steps: ["mix", "fry", "fry", "plate"] },
  { name: "スープ", icon: "soup", steps: ["cut", "mix", "fry", "plate"] },
  { name: "ピザ", icon: "pizza", steps: ["mix", "cut", "fry", "plate"] },
  { name: "サンドイッチ", icon: "sandwich", steps: ["cut", "fry", "cut", "plate"] },
  { name: "ケーキ", icon: "cake", steps: ["mix", "mix", "fry", "plate"] },
];

export const bpmFor = (dish: number) => Math.min(BPM_MAX, BPM_START + BPM_STEP * dish);

// dish 番目（0から）の料理。最初はメニューの順、ひと回りしたらでたらめ（前と同じ料理は出さない）
export function recipeFor(dish: number, previous: Recipe | null, random: () => number = Math.random): Recipe {
  if (dish < RECIPES.length) return RECIPES[dish];
  for (;;) {
    const recipe = RECIPES[Math.floor(random() * RECIPES.length)];
    if (recipe !== previous) return recipe;
  }
}

// タップの形（切る・混ぜるの1小節目）。皿が進むほど細かく、多くなる
function tapConfig(level: number): PatternConfig {
  if (level < 2) return { pads: 1, step: 4, sixteenthBeats: 0, minNotes: 3, maxNotes: 4, anchor: true };
  if (level < 4) return { pads: 1, step: 2, sixteenthBeats: 0, minNotes: 3, maxNotes: 5, anchor: true };
  if (level < 7) return { pads: 1, step: 2, sixteenthBeats: 1, minNotes: 4, maxNotes: 6, anchor: true };
  return { pads: 1, step: 2, sixteenthBeats: 2, minNotes: 5, maxNotes: 8, anchor: true };
}

const taps = (level: number, random: () => number): CookNote[] =>
  createCellPattern(tapConfig(level), null, random).map((note) => ({ kind: "tap", slot: note.slot }));

// 焼くの形（ジュー → ポン）。離してから次を押すまで、8分音符以上あける
const FRY_BARS: { level: number; notes: CookNote[] }[] = [
  {
    level: 0,
    notes: [
      { kind: "hold", slot: 0, end: 8 },
      { kind: "tap", slot: 12 },
    ],
  },
  { level: 0, notes: [{ kind: "hold", slot: 0, end: 12 }] },
  {
    level: 0,
    notes: [
      { kind: "tap", slot: 0 },
      { kind: "hold", slot: 4, end: 12 },
    ],
  },
  {
    level: 2,
    notes: [
      { kind: "hold", slot: 0, end: 4 },
      { kind: "hold", slot: 8, end: 12 },
    ],
  },
  {
    level: 2,
    notes: [
      { kind: "hold", slot: 0, end: 8 },
      { kind: "tap", slot: 10 },
      { kind: "tap", slot: 12 },
    ],
  },
  {
    level: 3,
    notes: [
      { kind: "hold", slot: 0, end: 4 },
      { kind: "tap", slot: 8 },
      { kind: "tap", slot: 12 },
    ],
  },
  {
    level: 4,
    notes: [
      { kind: "tap", slot: 0 },
      { kind: "tap", slot: 2 },
      { kind: "hold", slot: 4, end: 12 },
      { kind: "tap", slot: 14 },
    ],
  },
  {
    level: 5,
    notes: [
      { kind: "hold", slot: 0, end: 6 },
      { kind: "hold", slot: 8, end: 14 },
    ],
  },
];

function fryBar(level: number, avoid: CookNote[] | null, random: () => number): CookNote[] {
  const choices = FRY_BARS.filter((bar) => bar.level <= level && bar.notes !== avoid);
  return choices[Math.floor(random() * choices.length)].notes;
}

// 連打の目標の回数（3拍で）
export const mashTarget = (level: number) => 6 + Math.min(4, Math.floor(level / 2));

// 1つの作業（2小節）の音
export function createStep(kind: StepKind, level: number, random: () => number = Math.random): CookNote[][] {
  switch (kind) {
    case "cut": {
      const first = taps(level, random);
      let second = taps(level, random);
      // 2小節目は、1小節目と同じ形のこともある（くり返しで覚えやすい）
      if (random() < 0.4) second = first;
      return [first, second];
    }
    case "mix":
      return [taps(level, random), [{ kind: "mash", slot: 0, end: 12, target: mashTarget(level) }]];
    case "fry": {
      const first = fryBar(level, null, random);
      return [first, fryBar(level, first, random)];
    }
    case "plate":
      // 「トン・トン・トン・トン」「トン・トン・トン・（休み）」で、お皿が仕上がる
      return [
        level < 3
          ? [0, 4, 8, 12].map((slot) => ({ kind: "tap", slot }))
          : [0, 4, 8, 10, 12].map((slot) => ({ kind: "tap", slot })),
        [0, 4, 8].map((slot) => ({ kind: "tap", slot })),
      ];
  }
}

export const judgementValue = (hit: Judgement | "miss") => (hit === "perfect" ? 1 : hit === "great" ? 0.5 : 0);

export const judgementPoints = (hit: Judgement | "miss") =>
  hit === "perfect" ? PERFECT_POINTS : hit === "great" ? GREAT_POINTS : 0;

// 連打の結果（目標に届けば PERFECT、半分で GREAT）
export function mashResult(count: number, target: number): Judgement | "miss" {
  if (count >= target) return "perfect";
  if (count * 2 >= target) return "great";
  return "miss";
}

export const mashTapPoints = (count: number, target: number) => (count <= target ? MASH_TAP_POINTS : 0);

// できばえ（0〜1）から評価
export function rate(accuracy: number): { name: string; bonus: number; failed: boolean } {
  const rating = RATINGS.find((r) => accuracy >= r.min);
  return rating
    ? { name: rating.name, bonus: rating.bonus, failed: false }
    : { name: FAILED_RATING, bonus: 0, failed: true };
}
