import { waves, type Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

// 第2章 白銀の凍土
export const CHAPTER_2: readonly Stage[] = [
  {
    id: "2-1",
    name: "凍てつく入江",
    hint: "新しい誘導弾砲は、空の敵に2倍のダメージ。遠くまで届きます",
    paths: [
      [
        [-1, 1],
        [6, 1],
        [6, 4],
        [2, 4],
        [2, 7],
        [6, 7],
        [6, 10],
      ],
    ],
    decor: [
      ".......HR",
      ".......HR",
      "........R",
      ".........",
      "R.......R",
      "R....H...",
      ".........",
      ".........",
      "RC......R",
      "R.CR....R",
      "R.R.R...R",
    ],
    mood: "snow",
    gold: 270,
    hp: 1.1,
    waveHp: 0.2,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher"],
    skills: ["strike"],
    waves: waves(`
      rover 12 0.7
      drone 10 0.8
      skimmer 8 0.9
      tank 5 1.5, drone 6 0.9 +3
      strider 14 0.45
      skimmer 12 0.6, drone 8 0.7 +4
      carrier 5 1.6, mechanic 2 2 +2
      gunship 2 5, skimmer 8 0.8 +3
      drone 22 0.4
      tank 9 1.1, mechanic 3 1.6 +2
      skimmer 18 0.45
      carrier 6 1.4, drone 12 0.6 +4
      strider 20 0.32, skimmer 10 0.6 +4
      tank 12 0.9, drone 14 0.6 +4
      carrier 8 1.2, mechanic 4 1.5 +2
      gunship 3 5, skimmer 16 0.5 +3, tank 6 1.3 +8
    `),
  },
  {
    id: "2-2",
    name: "氷の輪",
    hint: "防盾車のバリアは、手数か電磁パルスで破りましょう",
    paths: [
      [
        [1, -1],
        [1, 7],
        [7, 7],
        [7, 2],
        [4, 2],
        [4, 10],
      ],
    ],
    decor: [
      "...R.RCR.",
      "........R",
      "H........",
      "........H",
      ".........",
      ".........",
      ".........",
      ".........",
      "........R",
      "RRR...RRC",
      ".RR..HRCR",
    ],
    mood: "blizzard",
    gold: 270,
    hp: 1.6,
    waveHp: 0.2,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher"],
    skills: ["strike", "pulse"],
    waves: waves(`
      skimmer 10 0.8
      warden 4 1.8
      rover 16 0.45, drone 6 0.9 +3
      warden 6 1.4, mechanic 2 2 +2
      skimmer 14 0.55, strider 8 0.6 +4
      tank 8 1.2, drone 8 0.8 +3
      warden 8 1.2, skimmer 10 0.6 +5
      breaker 1 1, rover 14 0.5 +2
      drone 20 0.45, warden 5 1.4 +2
      carrier 6 1.4, skimmer 12 0.6 +4
      warden 12 0.9, mechanic 3 1.6 +2
      strider 24 0.28
      tank 12 0.9, warden 6 1.3 +4
      carrier 7 1.3, drone 14 0.6 +4
      skimmer 24 0.35, warden 8 1.1 +4
      breaker 2 7, mechanic 4 1.5 +2, skimmer 14 0.6 +5
    `),
  },
  {
    id: "2-3",
    name: "吹雪の峠",
    hint: "火炎放射器は、道の合わさるところに置くとまとめて燃やせます",
    paths: [
      [
        [-1, 2],
        [3, 2],
        [3, 5],
        [6, 5],
        [6, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [9, 1],
        [6, 1],
        [6, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      ".R.CRR...",
      ".........",
      "....H...H",
      "....H...R",
      "RC.......",
      ".........",
      "RR.......",
      ".R.......",
      "R.C......",
      "RR.......",
      "RR....C..",
    ],
    mood: "blizzard",
    gold: 290,
    hp: 1.02,
    waveHp: 0.2,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer"],
    skills: ["strike", "pulse"],
    waves: waves(`
      rover 8 0.8, rover 8 0.8 @1
      skimmer 7 0.8, skimmer 7 0.8 +3 @1
      warden 4 1.5, drone 8 0.8 @1
      bomber 3 2.5, rover 14 0.45 @1
      tank 6 1.3, mechanic 3 1.6 +2 @1
      strider 10 0.5, strider 10 0.5 +3 @1
      warden 6 1.2 @1, skimmer 12 0.6 +2
      breaker 1 1, mechanic 3 1.8 +2, rover 12 0.5 @1
      bomber 6 1.6, drone 10 0.7 +3 @1
      carrier 4 1.5, carrier 4 1.5 @1
      tank 8 1.1, warden 6 1.2 +2 @1
      rover 22 0.3, rover 22 0.3 @1
      skimmer 14 0.5, skimmer 14 0.5 +3 @1, bomber 4 2 +4
      carrier 6 1.3, mechanic 4 1.4 +2, warden 6 1.2 @1
      strider 16 0.4, tank 10 1 @1
      bomber 8 1.4, warden 8 1.1 +3 @1
      breaker 1 1, breaker 1 1 +5 @1, gunship 2 5 +3, mechanic 4 1.6 +2
    `),
  },
  {
    id: "2-4",
    name: "割れた氷原",
    hint: "2本の道は、基地の手前まで合わさりません。両側の守りを見比べましょう",
    paths: [
      [
        [1, -1],
        [1, 4],
        [3, 4],
        [3, 7],
        [1, 7],
        [1, 9],
        [4, 9],
        [4, 10],
      ],
      [
        [7, -1],
        [7, 4],
        [5, 4],
        [5, 7],
        [7, 7],
        [7, 9],
        [4, 9],
        [4, 10],
      ],
    ],
    decor: [
      "...RCR...",
      "...RRR...",
      "H..RCRH..",
      "...C.....",
      "C........",
      ".......R.",
      "R........",
      "H........",
      ".........",
      ".........",
      "........R",
    ],
    mood: "snow",
    gold: 330,
    hp: 1.05,
    waveHp: 0.2,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer"],
    skills: ["strike", "pulse"],
    waves: waves(`
      rover 10 0.7, rover 10 0.7 @1
      skimmer 8 0.8, strider 8 0.7 @1
      warden 4 1.6, tank 4 1.6 @1
      bomber 4 2, drone 10 0.7 +2 @1
      carrier 3 1.8, carrier 3 1.8 @1
      mechanic 3 1.6 +1, rover 16 0.4, skimmer 10 0.6 @1
      tank 6 1.3, warden 6 1.3 @1
      gunship 1 1, breaker 1 1 +2 @1, rover 12 0.5 +3
      strider 14 0.4, strider 14 0.4 @1
      bomber 6 1.6, warden 7 1.2 +2 @1
      carrier 5 1.5, tank 7 1.2 @1, mechanic 3 1.6 +2
      skimmer 16 0.45, skimmer 16 0.45 @1
      drone 24 0.35, bomber 5 1.8 +3 @1
      warden 9 1, mechanic 4 1.4 +2, rover 24 0.3 @1
      tank 11 0.9, carrier 6 1.3 @1
      strider 18 0.35, skimmer 18 0.4 @1, bomber 5 1.8 +4
      breaker 2 6, ram 2 6 +2 @1, mechanic 4 1.6 +3, drone 14 0.6 +5 @1
    `),
  },
  {
    id: "2-5",
    name: "装甲飛行艦、来襲",
    hint: "ボスは空から来ます。基地の近くに、空に届く砲台を集めましょう",
    paths: [
      [
        [7, -1],
        [7, 3],
        [1, 3],
        [1, 6],
        [5, 6],
        [5, 8],
        [2, 8],
        [2, 10],
      ],
    ],
    decor: [
      "R....R...",
      ".CRCR....",
      ".........",
      ".........",
      "H.......H",
      "H......C.",
      ".......R.",
      ".......C.",
      "C.......R",
      "R.......R",
      "R...RC..R",
    ],
    mood: "aurora",
    gold: 330,
    hp: 1.47,
    waveHp: 0.2,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer"],
    skills: ["strike", "pulse"],
    waves: waves(`
      drone 14 0.6
      skimmer 14 0.55
      warden 7 1.2, mechanic 2 2 +2
      bomber 5 1.8, rover 14 0.45 +2
      tank 9 1.1, mechanic 3 1.6 +2
      strider 20 0.32
      carrier 6 1.4, drone 12 0.6 +3
      gunship 2 5, warden 6 1.3 +2
      skimmer 20 0.4, mechanic 3 1.6 +2
      bomber 8 1.3
      warden 12 0.9, tank 6 1.3 +4
      rover 34 0.24, drone 14 0.6 +3
      breaker 2 6, skimmer 12 0.6 +3
      carrier 9 1.1, mechanic 4 1.5 +2
      tank 14 0.8, bomber 6 1.7 +4
      strider 24 0.28, skimmer 16 0.45 +4
      gunship 3 4, warden 9 1.1 +3
      airship 1 1 +2, skimmer 12 0.9, bomber 4 4 +10, warden 6 1.8 +16
    `),
  },
];
