import { waves, type Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

// 第1章 赤砂の荒野
export const CHAPTER_1: readonly Stage[] = [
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
    hp: 1.2,
    waveHp: 0.11,
    towers: ["gun", "howitzer"],
    skills: [],
    waves: waves(`
      rover 6 1.3
      rover 9 1.1
      rover 6 0.6, rover 6 0.6 +7
      strider 6 1.1
      rover 10 0.6, strider 4 1 +5
      ram 1 1, rover 6 1 +3
      rover 16 0.45
      strider 8 0.7, rover 8 0.7 +4
      carrier 2 3, rover 10 0.7 +2
      strider 12 0.5
      carrier 3 2, strider 8 0.7 +4
      ram 1 1 +2, rover 18 0.45, strider 8 0.6 +8
    `),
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
    hp: 1.2,
    waveHp: 0.12,
    towers: ["gun", "howitzer", "cooler"],
    skills: [],
    waves: waves(`
      rover 8 1
      drone 5 1.4
      strider 8 0.8
      rover 12 0.5, drone 5 1.2 +4
      carrier 3 2.4
      strider 10 0.6, drone 6 0.9 +3
      gunship 1 1, rover 8 0.8 +3
      drone 14 0.6
      carrier 4 2, strider 8 0.7 +3
      rover 20 0.35, drone 10 0.7 +4
      strider 16 0.45
      carrier 5 1.7, drone 10 0.7 +4
      rover 14 0.4, strider 12 0.5 +5
      gunship 2 5 +1, rover 16 0.4, carrier 3 2 +7
    `),
  },
  {
    id: "1-3",
    name: "鉄鉱の丘",
    hint: "重戦車には電磁塔。中ボスが出たら軌道砲撃を落としましょう",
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
    hp: 1.02,
    waveHp: 0.13,
    towers: ["gun", "howitzer", "cooler", "coil"],
    skills: ["strike"],
    waves: waves(`
      rover 10 0.8
      tank 3 2.4
      strider 8 0.7, drone 4 1 +3
      tank 6 1.6
      rover 14 0.45, tank 3 2 +3
      drone 10 0.6, strider 8 0.7 +3
      carrier 4 1.8, tank 4 1.6 +4
      ram 1 1, tank 4 1.5 +3
      strider 16 0.4
      tank 10 1.1, drone 8 0.8 +5
      carrier 4 1.8, tank 6 1.2 +3, strider 8 0.6 +8
      drone 18 0.45
      rover 24 0.3, tank 6 1.2 +5
      carrier 7 1.3
      ram 2 6, tank 8 1.1 +3, drone 10 0.7 +8
    `),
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
    waveHp: 0.13,
    towers: ["gun", "howitzer", "cooler", "coil"],
    skills: ["strike"],
    waves: waves(`
      rover 6 1, rover 6 1 @1
      strider 5 0.9, strider 5 0.9 +3 @1
      tank 3 2, rover 8 0.7 @1
      mechanic 2 2 +2, rover 12 0.5, drone 5 1 @1
      carrier 2 2.5, carrier 2 2.5 @1
      tank 5 1.5 @1, strider 8 0.7 +2
      drone 8 0.7, drone 8 0.7 @1
      gunship 1 1 @1, mechanic 2 2 +2, rover 10 0.6 +1
      mechanic 3 1.8 +1, tank 5 1.4, strider 8 0.6 +4 @1
      carrier 3 2, carrier 3 2 @1, mechanic 2 2 +2
      tank 6 1.2, tank 6 1.2 @1, drone 10 0.7 +4
      strider 12 0.5, strider 12 0.5 +2 @1
      carrier 4 1.6, mechanic 3 1.6 +2, tank 5 1.4 @1
      rover 18 0.35, rover 18 0.35 @1, drone 8 0.8 +6
      tank 8 1.1, tank 8 1.1 @1, strider 10 0.5 +8 @1
      ram 1 1, ram 1 1 +4 @1, mechanic 4 1.6 +2, carrier 3 2 +6 @1
    `),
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
    hp: 1.2,
    waveHp: 0.14,
    towers: ["gun", "howitzer", "cooler", "coil"],
    skills: ["strike"],
    waves: waves(`
      rover 14 0.6
      strider 10 0.6
      drone 8 0.8, rover 10 0.6
      tank 6 1.4, mechanic 2 2 +3
      carrier 5 1.6
      strider 14 0.4, drone 8 0.7 +4
      tank 8 1.2, mechanic 3 1.8 +2
      ram 1 1, rover 14 0.5 +2, mechanic 2 2 +3
      carrier 5 1.5, rover 16 0.4 +4, drone 8 0.7 +8
      tank 10 0.9, strider 14 0.4 +6, mechanic 3 1.6 +3
      gunship 2 5, drone 10 0.7 +3
      rover 28 0.28, mechanic 4 1.5 +2
      carrier 8 1.2, strider 10 0.5 +5
      tank 14 0.8, mechanic 4 1.5 +3
      ram 2 5, gunship 1 1 +4, tank 6 1.2 +6
      strider 20 0.3, drone 16 0.5 +4
      fortress 1 1, rover 10 0.8 +4, drone 8 1.2 +12, tank 6 2 +18
    `),
  },
];
