// なかまはずれ探しの問題と点数（React に依存しない純粋関数）
import {
  COLOR_HUES,
  COLOR_LIGHTNESS,
  COLOR_STEPS,
  LEVEL_MAX,
  LEVEL_UP_EVERY,
  LEVELS,
  POINTS_PER_LEVEL,
} from "@/app/play/[slug]/_games/oddOneOut/constants";
import { TEXT_PAIRS } from "@/app/play/[slug]/_games/oddOneOut/pairs";

// 絵の種類（PictureTile.tsx で描く）
export const PICTURES = ["face", "fish", "clock", "flower", "cat", "apple", "house", "car"] as const;
export type PictureName = (typeof PICTURES)[number];

// マス1つの見た目。絵の variant は 0 がふつうの絵、1〜3 が違いのある絵（数が大きいほど違いが細かい）
export type Tile =
  | { kind: "text"; text: string }
  | { kind: "color"; color: string }
  | { kind: "picture"; name: PictureName; variant: 0 | 1 | 2 | 3 };

export type Question = {
  size: number;
  // なかまはずれのマス（左上から右へ数えた番号）
  answer: number;
  common: Tile;
  odd: Tile;
  // 同じ問題が続かないようにするための名前
  key: string;
};

type Kind = keyof typeof TEXT_PAIRS | "color" | "picture";
// 出やすさ。漢字と絵を多めにする
const KINDS: Kind[] = ["kanji", "kanji", "kanji", "kana", "letters", "color", "picture", "picture", "picture"];

const pick = <T>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)];

function makeTiles(kind: Kind, tier: 1 | 2 | 3, random: () => number): { tiles: [Tile, Tile]; key: string } {
  if (kind === "color") {
    const hue = pick(COLOR_HUES, random);
    const half = COLOR_STEPS[tier] / 2;
    const tile = (sign: number): Tile => ({
      kind: "color",
      color: `oklch(${(COLOR_LIGHTNESS + sign * half).toFixed(4)} 0.13 ${hue})`,
    });
    return { tiles: [tile(1), tile(-1)], key: `color${hue}` };
  }
  if (kind === "picture") {
    const name = pick(PICTURES, random);
    return {
      tiles: [
        { kind: "picture", name, variant: 0 },
        { kind: "picture", name, variant: tier },
      ],
      key: name,
    };
  }
  const [a, b] = pick(TEXT_PAIRS[kind][tier], random);
  return {
    tiles: [
      { kind: "text", text: a },
      { kind: "text", text: b },
    ],
    key: `${a}${b}`,
  };
}

// 次の問題。直前と同じ組・同じ場所は出さない
export function createQuestion(level: number, previous: Question | null, random: () => number = Math.random): Question {
  const { size, tiers } = LEVELS[Math.min(level, LEVELS.length) - 1];
  for (;;) {
    const { tiles, key } = makeTiles(pick(KINDS, random), pick(tiers, random), random);
    const answer = Math.floor(random() * size * size);
    if (key === previous?.key || answer === previous?.answer) continue;
    const [common, odd] = random() < 0.5 ? tiles : [tiles[1], tiles[0]];
    return { size, answer, common, odd, key };
  }
}

// 見つけた数からレベル（1から LEVEL_MAX まで）
export const levelFor = (found: number) => Math.min(LEVEL_MAX, 1 + Math.floor(found / LEVEL_UP_EVERY));
// 1問の点
export const pointsFor = (level: number) => level * POINTS_PER_LEVEL;
