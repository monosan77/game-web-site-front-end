import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import type { SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export type Cell = readonly [x: number, y: number];

// 波の中のひとまとまり。count 体を gap 秒おきに、波が始まって after 秒後から、path 番目の道に出す
export type SpawnGroup = { kind: EnemyKind; count: number; gap: number; after: number; path: number };

export type Mood =
  | "dusk"
  | "noon"
  | "iron"
  | "storm"
  | "night"
  | "snow"
  | "blizzard"
  | "aurora"
  | "forge"
  | "ash"
  | "magma"
  | "steel"
  | "volt"
  | "core";

export type Stage = {
  id: string;
  name: string;
  hint: string;
  // 道の曲がり角。最初は盤の外から始まり、最後は基地（いちばん下の行へ、下向きに入る）
  paths: readonly (readonly Cell[])[];
  // 砲台を置けないところ（R 岩 / C 資材の山 / H 穴）。. は空き地。道の上は . にしておく
  decor: readonly string[];
  // 時間帯と天気。色は scene/moods.ts
  mood: Mood;
  gold: number;
  // 敵の体力の倍率。waveHp は波が進むごとに増える割合
  hp: number;
  waveHp: number;
  towers: readonly TowerKind[];
  skills: readonly SkillKey[];
  waves: readonly (readonly SpawnGroup[])[];
};

// 1行が1つの波。"rover 8 0.9 +3 @1" = 無人車8台を0.9秒おきに、3秒後から、2本目の道に
export const waves = (text: string): SpawnGroup[][] =>
  text
    .trim()
    .split("\n")
    .map((line) =>
      line.split(",").map((part) => {
        const [kind, count, gap, ...options] = part.trim().split(/\s+/);
        const option = (mark: string) => Number(options.find((o) => o.startsWith(mark))?.slice(1) ?? 0);
        return {
          kind: kind as EnemyKind,
          count: Number(count),
          gap: Number(gap),
          after: option("+"),
          path: option("@"),
        };
      }),
    );
