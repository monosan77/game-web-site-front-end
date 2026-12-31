import type { EnemyKind } from "@/app/play/[slug]/_games/toride/enemies";
import type { TowerKind } from "@/app/play/[slug]/_games/toride/towers";

export type Cell = readonly [x: number, y: number];

// 波の中のひとまとまり。count 体を gap 秒おきに、波が始まって after 秒後から、path 番目の道に出す
export type SpawnGroup = { kind: EnemyKind; count: number; gap: number; after: number; path: number };

export type Stage = {
  id: string;
  name: string;
  hint: string;
  // 道の曲がり角。最初は盤の外から始まり、最後は城
  paths: readonly (readonly Cell[])[];
  // 砦を置けない飾り（T 木 / R 岩 / W 池）。. は草。道の上は . にしておく
  decor: readonly string[];
  // 地面の色（市松に塗る2色）
  ground: readonly [string, string];
  gold: number;
  // 敵の体力の倍率。waveHp は波が進むごとに増える割合
  hp: number;
  waveHp: number;
  towers: readonly TowerKind[];
  waves: readonly (readonly SpawnGroup[])[];
};

// "slime 8 0.9 +3 @1" = スライム8体を0.9秒おきに、3秒後から、2本目の道に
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
    name: "はじまりの草原",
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
      "TT.....TT",
      "T.......T",
      ".........",
      "......R..",
      ".........",
      ".........",
      ".........",
      "T........",
      ".........",
      ".R.....TT",
      "TT....TTT",
    ],
    ground: ["#93d36c", "#9bd975"],
    gold: 170,
    hp: 1,
    waveHp: 0.11,
    towers: ["archer", "cannon"],
    waves: [
      wave("slime 6 1.3"),
      wave("slime 9 1.1"),
      wave("slime 6 0.6, slime 6 0.6 +7"),
      wave("boar 6 1.1"),
      wave("slime 10 0.6, boar 4 1 +5"),
      wave("slime 16 0.45"),
      wave("boar 8 0.7, slime 8 0.7 +4"),
      wave("bigSlime 2 3, slime 10 0.7 +2"),
    ],
  },
  {
    id: "1-2",
    name: "こうもりの森",
    hint: "空の敵が来ます。大砲だけでは守れません",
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
      "T.TTT..TT",
      "T........",
      "..T......",
      ".........",
      "T.....T..",
      "TT.......",
      ".........",
      "......T.T",
      "T........",
      ".........",
      "TT.R....T",
    ],
    ground: ["#7cc070", "#85c779"],
    gold: 190,
    hp: 1.1,
    waveHp: 0.12,
    towers: ["archer", "cannon", "ice"],
    waves: [
      wave("slime 8 1"),
      wave("bat 5 1.4"),
      wave("boar 8 0.8"),
      wave("slime 12 0.5, bat 5 1.2 +4"),
      wave("bigSlime 3 2.4"),
      wave("boar 10 0.6, bat 6 0.9 +3"),
      wave("bat 14 0.6"),
      wave("bigSlime 4 2, boar 8 0.7 +3"),
      wave("slime 20 0.35, bat 10 0.7 +4"),
    ],
  },
  {
    id: "1-3",
    name: "よろいの岩場",
    hint: "よろいガメには魔法。新しい砦を試しましょう",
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
      "RR..R....",
      ".........",
      ".........",
      "....R...R",
      "........R",
      ".........",
      ".R.....R.",
      ".........",
      "........R",
      "....R....",
      "R.....RRR",
    ],
    ground: ["#c3ca7d", "#cbd187"],
    gold: 220,
    hp: 1.05,
    waveHp: 0.12,
    towers: ["archer", "cannon", "ice", "magic"],
    waves: [
      wave("slime 10 0.8"),
      wave("turtle 3 2.4"),
      wave("boar 8 0.7, bat 4 1 +3"),
      wave("turtle 6 1.6"),
      wave("slime 14 0.45, turtle 3 2 +3"),
      wave("bat 10 0.6, boar 8 0.7 +3"),
      wave("bigSlime 4 1.8, turtle 4 1.6 +4"),
      wave("boar 16 0.4"),
      wave("turtle 10 1.1, bat 8 0.8 +5"),
      wave("bigSlime 4 1.8, turtle 6 1.2 +3, boar 8 0.6 +8"),
    ],
  },
  {
    id: "1-4",
    name: "ふたまたの谷",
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
      "T..TWT..T",
      "....W....",
      "T...W....",
      "........T",
      "T........",
      "T........",
      "....W....",
      "....W....",
      ".........",
      "T.......T",
      "TTT...TTT",
    ],
    ground: ["#8ccb7a", "#95d284"],
    gold: 260,
    hp: 1.05,
    waveHp: 0.12,
    towers: ["archer", "cannon", "ice", "magic"],
    waves: [
      wave("slime 6 1, slime 6 1 @1"),
      wave("boar 5 0.9, boar 5 0.9 +3 @1"),
      wave("turtle 3 2, slime 8 0.7 @1"),
      wave("mushroom 2 2 +2, slime 12 0.5, bat 5 1 @1"),
      wave("bigSlime 2 2.5, bigSlime 2 2.5 @1"),
      wave("turtle 5 1.5 @1, boar 8 0.7 +2"),
      wave("bat 8 0.7, bat 8 0.7 @1"),
      wave("mushroom 3 1.8 +1, turtle 5 1.4, boar 8 0.6 +4 @1"),
      wave("bigSlime 3 2, bigSlime 3 2 @1, mushroom 2 2 +2"),
      wave("turtle 6 1.2, turtle 6 1.2 @1, bat 10 0.7 +4, boar 10 0.5 +8 @1"),
    ],
  },
  {
    id: "1-5",
    name: "王さまの行進",
    hint: "最後の波にボスが出ます。砦を進化させて備えましょう",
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
      "TT....RTT",
      "........T",
      "........T",
      "....W....",
      ".........",
      "T........",
      "....W....",
      "........T",
      ".......TT",
      "......TTT",
      "TTT....TT",
    ],
    ground: ["#a3cf6d", "#abd677"],
    gold: 260,
    hp: 1.1,
    waveHp: 0.13,
    towers: ["archer", "cannon", "ice", "magic"],
    waves: [
      wave("slime 14 0.6"),
      wave("boar 10 0.6"),
      wave("bat 8 0.8, slime 10 0.6"),
      wave("turtle 6 1.4, mushroom 2 2 +3"),
      wave("bigSlime 5 1.6"),
      wave("boar 14 0.4, bat 8 0.7 +4"),
      wave("turtle 8 1.2, mushroom 3 1.8 +2"),
      wave("bigSlime 5 1.5, slime 16 0.4 +4, bat 8 0.7 +8"),
      wave("turtle 10 0.9, boar 14 0.4 +6, mushroom 3 1.6 +3"),
      wave("king 1 1, slime 10 0.8 +4, bat 8 1.2 +12, turtle 5 2 +18"),
    ],
  },
];
