import { waves, type Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

// 第3章 黒煙の精錬所
export const CHAPTER_3: readonly Stage[] = [
  {
    id: "3-1",
    name: "煤煙の谷",
    hint: "加速砲は一直線に貫きます。長いまっすぐな道の先に置きましょう",
    paths: [
      [
        [4, -1],
        [4, 2],
        [7, 2],
        [7, 5],
        [1, 5],
        [1, 8],
        [6, 8],
        [6, 10],
      ],
    ],
    decor: [
      "RR.......",
      "RRR....HC",
      "RCR......",
      ".CR......",
      "R.......H",
      ".........",
      ".........",
      ".......RR",
      ".........",
      "..H.....R",
      ".R..R....",
    ],
    mood: "ash",
    gold: 300,
    hp: 1.25,
    waveHp: 0.25,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance"],
    skills: ["strike", "pulse"],
    waves: waves(`
      rover 16 0.5
      mole 7 1.2
      tank 7 1.2, drone 8 0.8 +3
      strider 16 0.4, mechanic 2 2 +2
      mole 10 0.9, rover 12 0.5 +4
      warden 9 1.1
      bomber 6 1.6, mole 6 1.3 +3
      excavator 1 1, rover 14 0.5 +2
      carrier 7 1.3, mechanic 3 1.6 +2
      tank 13 0.85
      mole 16 0.65, drone 10 0.7 +4
      warden 10 1, skimmer 14 0.5 +4
      rover 34 0.24, tank 6 1.3 +4
      bomber 9 1.3, strider 14 0.45 +4
      carrier 9 1.1, mole 8 1 +5
      excavator 2 7, tank 9 1.1 +3, mechanic 4 1.5 +2
    `),
  },
  {
    id: "3-2",
    name: "搬出レーン",
    hint: "長い道を何度も折り返します。切り札の「過給」は、敵が密集したときに",
    paths: [
      [
        [-1, 1],
        [7, 1],
        [7, 3],
        [1, 3],
        [1, 5],
        [7, 5],
        [7, 7],
        [1, 7],
        [1, 9],
        [4, 9],
        [4, 10],
      ],
    ],
    decor: [
      "........C",
      ".........",
      ".........",
      "........R",
      ".........",
      "........C",
      "H........",
      ".........",
      ".......RR",
      "......CRR",
      ".R...HCRR",
    ],
    mood: "forge",
    gold: 300,
    hp: 1.22,
    waveHp: 0.25,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 20 0.4
      skimmer 14 0.55
      mole 9 1, tank 5 1.4 +3
      drone 16 0.5, bomber 4 2 +3
      jammer 3 2, rover 16 0.4 +2
      warden 10 1, mechanic 3 1.6 +2
      carrier 7 1.3, strider 12 0.5 +4
      excavator 1 1, breaker 1 1 +5, rover 14 0.5 +2
      tank 13 0.85, jammer 3 2 +3
      mole 18 0.6
      bomber 9 1.3, skimmer 14 0.5 +3
      rover 40 0.2, mechanic 5 1.3 +2
      jammer 5 1.6, warden 10 1 +2
      carrier 11 1, drone 14 0.6 +5
      strider 26 0.27, mole 12 0.8 +4
      tank 17 0.7, jammer 4 1.8 +3
      excavator 2 6, breaker 2 6 +3, mechanic 5 1.4 +2, bomber 6 1.8 +6
    `),
  },
  {
    id: "3-3",
    name: "横穴の溶鉱炉",
    hint: "基地のすぐそばの横穴からも敵が来ます。管制塔で、まわりの砲台を強くしましょう",
    paths: [
      [
        [1, -1],
        [1, 3],
        [4, 3],
        [4, 6],
        [2, 6],
        [2, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [9, 1],
        [6, 1],
        [6, 3],
        [4, 3],
        [4, 6],
        [2, 6],
        [2, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [9, 6],
        [7, 6],
        [7, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "...R.R...",
      "H..CR....",
      ".........",
      "........C",
      "......H.C",
      "......CH.",
      ".........",
      "R........",
      "C........",
      "C.......R",
      "RC....RR.",
    ],
    mood: "magma",
    gold: 340,
    hp: 1.23,
    waveHp: 0.25,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 10 0.7, rover 10 0.7 @1
      mole 5 1.2, skimmer 8 0.8 @1
      tank 6 1.3, rover 5 1.5 +3 @2
      warden 5 1.4, drone 10 0.7 @1
      jammer 3 2 +1, strider 14 0.45 @1
      carrier 4 1.6, carrier 3 1.8 @1, strider 5 1.2 +5 @2
      mole 10 0.9 @1, mechanic 3 1.6 +2 @1
      excavator 1 1, rover 12 0.5 @1, rover 6 1.2 +4 @2
      bomber 7 1.5, warden 6 1.3 +2 @1
      tank 8 1.1, tank 6 1.3 +2 @1, jammer 2 2 +3
      rover 24 0.3, rover 24 0.3 @1
      skimmer 14 0.5, skimmer 12 0.6 @1, mole 4 1.6 +4 @2
      carrier 6 1.3, warden 7 1.2 @1, mechanic 4 1.4 +2
      bomber 9 1.3, drone 18 0.45 @1
      jammer 4 1.6, tank 12 0.9 @1, strider 7 1 +5 @2
      mole 14 0.7, strider 18 0.36 @1
      excavator 1 1, excavator 1 1 +5 @1, breaker 1 1 +3, mechanic 4 1.6 +2, warden 4 1.8 +6 @2
    `),
  },
  {
    id: "3-4",
    name: "配管の十字路",
    hint: "2本の道が交わるところは、一度に両方をねらえます",
    paths: [
      [
        [1, -1],
        [1, 2],
        [7, 2],
        [7, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [9, 5],
        [1, 5],
        [1, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "H..CCRRRR",
      "........R",
      ".........",
      ".R.......",
      ".........",
      ".........",
      ".........",
      ".........",
      "........H",
      "R.......H",
      "RC....RCR",
    ],
    mood: "ash",
    gold: 340,
    hp: 1.12,
    waveHp: 0.25,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 12 0.6, rover 12 0.6 @1
      mole 6 1.2, mole 6 1.2 @1
      tank 6 1.3, strider 12 0.5 @1
      bomber 5 1.8, drone 12 0.6 @1
      warden 6 1.3, mechanic 3 1.6 +2, jammer 2 2.5 +2 @1
      carrier 4 1.6, skimmer 12 0.55 @1
      tank 8 1.1 @1, mole 8 1 +2
      ram 2 5, excavator 1 1 +3 @1, mechanic 2 2 +3
      rover 26 0.28, warden 7 1.2 @1
      jammer 4 1.7, tank 9 1 @1
      strider 18 0.36, skimmer 18 0.4 @1
      bomber 10 1.2, carrier 5 1.5 @1
      mole 14 0.7, mechanic 4 1.4 +2, warden 8 1.1 @1
      tank 12 0.85, jammer 4 1.7 +2 @1
      carrier 8 1.1, drone 20 0.42 @1
      rover 34 0.22, mole 14 0.7 @1
      warden 12 0.9, bomber 8 1.4 @1, mechanic 4 1.5 +2
      excavator 2 5, breaker 2 6 +2 @1, jammer 4 2 +4, tank 8 1.2 +6 @1
    `),
  },
  {
    id: "3-5",
    name: "熔鉄巨兵、来襲",
    hint: "ボスは近くの砲台を止めます。遠くから届く砲台も用意しましょう",
    paths: [
      [
        [1, -1],
        [1, 2],
        [7, 2],
        [7, 4],
        [2, 4],
        [2, 6],
        [7, 6],
        [7, 8],
        [3, 8],
        [3, 10],
      ],
    ],
    decor: [
      "...CRC.C.",
      "........R",
      ".........",
      ".........",
      "R........",
      "........H",
      "R........",
      "RR.......",
      "R........",
      ".R.....HR",
      "CRH...RCC",
    ],
    mood: "magma",
    gold: 340,
    hp: 1.32,
    waveHp: 0.25,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 22 0.36
      mole 10 0.9
      tank 10 1, jammer 2 2.5 +3
      strider 20 0.32, drone 10 0.7 +3
      warden 11 0.95, mechanic 3 1.6 +2
      bomber 8 1.4, skimmer 12 0.6 +3
      carrier 8 1.2, jammer 3 2 +3
      excavator 2 6, rover 16 0.45 +2
      mole 18 0.6, mechanic 4 1.4 +2
      tank 16 0.75
      rover 44 0.18, drone 14 0.6 +4
      warden 14 0.8, jammer 4 1.7 +2
      breaker 2 6, gunship 2 5 +3, skimmer 14 0.55 +2
      carrier 11 1, mole 10 0.9 +5
      bomber 12 1.05, strider 18 0.36 +4
      tank 18 0.68, mechanic 5 1.3 +2, jammer 3 2 +4
      excavator 2 5, ram 2 6 +3, warden 8 1.2 +4
      skimmer 26 0.32, mole 14 0.7 +5
      crucible 1 1 +1, tank 10 1.4 +4, jammer 3 3 +8, mole 8 1.6 +14
    `),
  },
];
