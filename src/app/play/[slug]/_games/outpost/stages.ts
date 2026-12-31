import { CHAPTER_1 } from "@/app/play/[slug]/_games/outpost/maps/chapter1";
import { CHAPTER_2 } from "@/app/play/[slug]/_games/outpost/maps/chapter2";
import { CHAPTER_3 } from "@/app/play/[slug]/_games/outpost/maps/chapter3";
import { CHAPTER_4 } from "@/app/play/[slug]/_games/outpost/maps/chapter4";
import type { Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

export type { Cell, Mood, Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

export const CHAPTERS: readonly { name: string; stages: readonly Stage[] }[] = [
  { name: "赤砂の荒野", stages: CHAPTER_1 },
  { name: "白銀の凍土", stages: CHAPTER_2 },
  { name: "黒煙の精錬所", stages: CHAPTER_3 },
  { name: "敵の中枢", stages: CHAPTER_4 },
];
export const STAGES: readonly Stage[] = CHAPTERS.flatMap(({ stages }) => stages);
