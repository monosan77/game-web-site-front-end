import { STAR_LOSS, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import { STAGES } from "@/app/play/[slug]/_games/outpost/stages";
import { spentStars, type UpgradeLevels } from "@/app/play/[slug]/_games/outpost/upgrades";

// 作っているあいだの確認用。URL に ?stages=all を付けて開くと、全部のステージが開いた別の保存データで遊べる
const PREVIEW = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("stages") === "all";
const PREFIX = PREVIEW ? "outpost-defense:preview" : "outpost-defense";

export const PROGRESS_KEY = `${PREFIX}:progress`;
export const BATTLE_KEY = `${PREFIX}:battle`;

// ステージの進み具合。stars は、ステージと難易度ごとの、これまででいちばん多い★
export type Progress = {
  stars: Partial<Record<string, Partial<Record<DifficultyKey, number>>>>;
  upgrades: UpgradeLevels;
};

export const EMPTY_PROGRESS: Progress = {
  stars: PREVIEW ? Object.fromEntries(STAGES.map(({ id }) => [id, { normal: 2 }])) : {},
  upgrades: {},
};

export const starsAt = (progress: Progress, stageId: string, difficulty: DifficultyKey) =>
  progress.stars[stageId]?.[difficulty] ?? 0;

export const totalStars = (progress: Progress) =>
  Object.values(progress.stars).reduce(
    (sum, stage) => sum + Object.values(stage ?? {}).reduce((s, stars) => s + stars, 0),
    0,
  );

// まだ使っていない★
export const freeStars = (progress: Progress) => totalStars(progress) - spentStars(progress.upgrades);

export const isCleared = (progress: Progress, stageId: string) =>
  Object.values(progress.stars[stageId] ?? {}).some((stars) => stars > 0);

// 前のステージをクリアすると開く
export const isOpen = (progress: Progress, index: number) => index === 0 || isCleared(progress, STAGES[index - 1].id);

export function recordStars(progress: Progress, stageId: string, difficulty: DifficultyKey, stars: number): Progress {
  if (stars <= starsAt(progress, stageId, difficulty)) return progress;
  return { ...progress, stars: { ...progress.stars, [stageId]: { ...progress.stars[stageId], [difficulty]: stars } } };
}

export const STAR_RULE = `失った耐久が${STAR_LOSS[0]}以下で★3、${STAR_LOSS[1]}以下で★2`;
