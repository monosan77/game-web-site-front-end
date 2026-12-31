import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export type Cell = readonly [x: number, y: number];

// 波の中のひとまとまり。count 体を gap 秒おきに、波が始まって after 秒後から、path 番目の道に出す
export type SpawnGroup = { kind: EnemyKind; count: number; gap: number; after: number; path: number };

export type Mood = "dusk" | "noon" | "iron" | "storm" | "night";

export type Stage = {
  id: string;
  name: string;
  hint: string;
  // 道の曲がり角。最初は盤の外から始まり、最後は基地
  paths: readonly (readonly Cell[])[];
  // 砲台を置けないところ（R 岩 / C 資材の山 / H 採掘の穴）。. は空き地。道の上は . にしておく
  decor: readonly string[];
  // 時間帯と天気。色は scene/moods.ts
  mood: Mood;
  gold: number;
  // 敵の体力の倍率。waveHp は波が進むごとに増える割合
  hp: number;
  waveHp: number;
  towers: readonly TowerKind[];
  waves: readonly (readonly SpawnGroup[])[];
};

// "rover 8 0.9 +3 @1" = 無人車8台を0.9秒おきに、3秒後から、2本目の道に
const wave = (text: string): SpawnGroup[] =>
  text.split(",").map((part) => {
    const [kind, count, gap, ...options] = part.trim().split(/\s+/);
    const option = (mark: string) => Number(options.find((o) => o.startsWith(mark))?.slice(1) ?? 0);
    return {
      kind: kind as EnemyKind,
      count: Number(count),
      gap: Number(gap),
      after: option("+"),
      path: option("@"),
    };
  });

export const STAGES: readonly Stage[] = [
  {
    id: "1-1",
    name: "東の採掘場",
    hint: "道の曲がり角のそばに置くと、長く攻撃できます",
    paths: [
      [
        [4, -1],
        [4, 2],
        [1, 2],
        [1, 5],
        [7, 5],
        [7, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "RC.....RR",
      "R.......C",
      ".........",
      "......R..",
      ".........",
      ".........",
      ".........",
      "R........",
      ".........",
      ".R.....CR",
      "RR....CRR",
    ],
    mood: "dusk",
    gold: 170,
    hp: 1,
    waveHp: 0.11,
    towers: ["gun", "howitzer"],
    waves: [
      wave("rover 6 1.3"),
      wave("rover 9 1.1"),
      wave("rover 6 0.6, rover 6 0.6 +7"),
      wave("strider 6 1.1"),
      wave("rover 10 0.6, strider 4 1 +5"),
      wave("rover 16 0.45"),
      wave("strider 8 0.7, rover 8 0.7 +4"),
      wave("carrier 2 3, rover 10 0.7 +2"),
    ],
  },
  {
    id: "1-2",
    name: "風の谷",
    hint: "空の敵が来ます。榴弾砲だけでは守れません",
    paths: [
      [
        [1, -1],
        [1, 3],
        [4, 3],
        [4, 1],
        [7, 1],
        [7, 6],
        [2, 6],
        [2, 9],
        [6, 9],
        [6, 10],
      ],
    ],
    decor: [
      "R.CRR..RC",
      "R........",
      "..R......",
      ".........",
      "R.....C..",
      "RR.......",
      ".........",
      "......R.C",
      "R........",
      ".........",
      "RR.C....R",
    ],
    mood: "noon",
    gold: 190,
    hp: 1.1,
    waveHp: 0.12,
    towers: ["gun", "howitzer", "cooler"],
    waves: [
      wave("rover 8 1"),
      wave("drone 5 1.4"),
      wave("strider 8 0.8"),
      wave("rover 12 0.5, drone 5 1.2 +4"),
      wave("carrier 3 2.4"),
      wave("strider 10 0.6, drone 6 0.9 +3"),
      wave("drone 14 0.6"),
      wave("carrier 4 2, strider 8 0.7 +3"),
      wave("rover 20 0.35, drone 10 0.7 +4"),
    ],
  },
  {
    id: "1-3",
    name: "鉄鉱の丘",
    hint: "重戦車には電磁塔。新しい砲台を試しましょう",
    paths: [
      [
        [7, -1],
        [7, 2],
        [1, 2],
        [1, 5],
        [5, 5],
        [5, 8],
        [2, 8],
        [2, 10],
      ],
    ],
    decor: [
      "RR..C....",
      ".........",
      ".........",
      "....R...R",
      "........R",
      ".........",
      ".C.....R.",
      ".........",
      "........R",
      "....R....",
      "C.....RRR",
    ],
    mood: "iron",
    gold: 220,
    hp: 1.05,
    waveHp: 0.12,
    towers: ["gun", "howitzer", "cooler", "coil"],
    waves: [
      wave("rover 10 0.8"),
      wave("tank 3 2.4"),
      wave("strider 8 0.7, drone 4 1 +3"),
      wave("tank 6 1.6"),
      wave("rover 14 0.45, tank 3 2 +3"),
      wave("drone 10 0.6, strider 8 0.7 +3"),
      wave("carrier 4 1.8, tank 4 1.6 +4"),
      wave("strider 16 0.4"),
      wave("tank 10 1.1, drone 8 0.8 +5"),
      wave("carrier 4 1.8, tank 6 1.2 +3, strider 8 0.6 +8"),
    ],
  },
  {
    id: "1-4",
    name: "ふたまたの峡谷",
    hint: "入口は2つ。道が合わさるところを守りましょう",
    paths: [
      [
        [1, -1],
        [1, 3],
        [3, 3],
        [3, 6],
        [1, 6],
        [1, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [7, -1],
        [7, 2],
        [5, 2],
        [5, 5],
        [7, 5],
        [7, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "C..RHR..R",
      "....H....",
      "C...H....",
      "........R",
      "R........",
      "R........",
      "....H....",
      "....H....",
      ".........",
      "C.......R",
      "RRC...RRR",
    ],
    mood: "storm",
    gold: 260,
    hp: 1.05,
    waveHp: 0.12,
    towers: ["gun", "howitzer", "cooler", "coil"],
    waves: [
      wave("rover 6 1, rover 6 1 @1"),
      wave("strider 5 0.9, strider 5 0.9 +3 @1"),
      wave("tank 3 2, rover 8 0.7 @1"),
      wave("mechanic 2 2 +2, rover 12 0.5, drone 5 1 @1"),
      wave("carrier 2 2.5, carrier 2 2.5 @1"),
      wave("tank 5 1.5 @1, strider 8 0.7 +2"),
      wave("drone 8 0.7, drone 8 0.7 @1"),
      wave("mechanic 3 1.8 +1, tank 5 1.4, strider 8 0.6 +4 @1"),
      wave("carrier 3 2, carrier 3 2 @1, mechanic 2 2 +2"),
      wave("tank 6 1.2, tank 6 1.2 @1, drone 10 0.7 +4, strider 10 0.5 +8 @1"),
    ],
  },
  {
    id: "1-5",
    name: "六脚要塞、来襲",
    hint: "最後の波にボスが出ます。砲台を進化させて備えましょう",
    paths: [
      [
        [4, -1],
        [4, 1],
        [1, 1],
        [1, 4],
        [7, 4],
        [7, 7],
        [1, 7],
        [1, 9],
        [5, 9],
        [5, 10],
      ],
    ],
    decor: [
      "CR....RRC",
      "........R",
      "........R",
      "....H....",
      ".........",
      "R........",
      "....H....",
      "........C",
      ".......RR",
      "......RCR",
      "RRC....RR",
    ],
    mood: "night",
    gold: 260,
    hp: 1.1,
    waveHp: 0.13,
    towers: ["gun", "howitzer", "cooler", "coil"],
    waves: [
      wave("rover 14 0.6"),
      wave("strider 10 0.6"),
      wave("drone 8 0.8, rover 10 0.6"),
      wave("tank 6 1.4, mechanic 2 2 +3"),
      wave("carrier 5 1.6"),
      wave("strider 14 0.4, drone 8 0.7 +4"),
      wave("tank 8 1.2, mechanic 3 1.8 +2"),
      wave("carrier 5 1.5, rover 16 0.4 +4, drone 8 0.7 +8"),
      wave("tank 10 0.9, strider 14 0.4 +6, mechanic 3 1.6 +3"),
      wave("fortress 1 1, rover 10 0.8 +4, drone 8 1.2 +12, tank 5 2 +18"),
    ],
  },
];
