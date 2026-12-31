import { waves, type Stage } from "@/app/play/[slug]/_games/outpost/maps/define";

// 第4章 敵の中枢
export const CHAPTER_4: readonly Stage[] = [
  {
    id: "4-1",
    name: "鋼の外郭",
    hint: "迷彩機は、すぐ近くの砲台にしか見えません。管制塔で見破りましょう",
    paths: [
      [
        [2, -1],
        [2, 3],
        [6, 3],
        [6, 6],
        [3, 6],
        [3, 9],
        [5, 9],
        [5, 10],
      ],
    ],
    decor: [
      "R...R.RC.",
      "R....R.R.",
      "R......R.",
      "........R",
      ".........",
      "...H...H.",
      ".R......C",
      "C.......R",
      ".........",
      ".C.....R.",
      "..H.....R",
    ],
    mood: "steel",
    gold: 350,
    hp: 1.12,
    waveHp: 0.3,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 24 0.34
      phantom 6 1.2
      tank 10 1, mechanic 3 1.6 +2
      drone 18 0.45, bomber 5 1.8 +3
      juggernaut 2 4, rover 16 0.4 +2
      warden 11 0.95, skimmer 10 0.6 +4
      phantom 11 0.8, mole 8 1 +3
      commander 1 1, strider 18 0.4 +1
      carrier 9 1.1, jammer 3 2 +3
      juggernaut 4 2.6, mechanic 4 1.5 +2
      mole 18 0.6, drone 14 0.55 +4
      phantom 16 0.55, warden 8 1.1 +4
      tank 18 0.65, bomber 7 1.5 +4
      rover 46 0.17, jammer 4 1.7 +2
      juggernaut 6 2.2, skimmer 18 0.45 +3
      carrier 12 0.95, phantom 10 0.9 +5
      commander 2 7, tank 12 0.9 +1, bomber 8 1.4 +5
    `),
  },
  {
    id: "4-2",
    name: "双子の送電塔",
    hint: "左右から同時に攻めてきます。まんなかの列が守りの要です",
    paths: [
      [
        [-1, 2],
        [3, 2],
        [3, 5],
        [1, 5],
        [1, 8],
        [4, 8],
        [4, 10],
      ],
      [
        [9, 2],
        [5, 2],
        [5, 5],
        [7, 5],
        [7, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "RRC...RCR",
      ".........",
      ".........",
      ".........",
      "R........",
      ".........",
      "........H",
      "........H",
      ".........",
      "........R",
      "RCRH..RRC",
    ],
    mood: "volt",
    gold: 370,
    hp: 0.78,
    waveHp: 0.3,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 12 0.6, rover 12 0.6 @1
      phantom 5 1.2, skimmer 10 0.7 @1
      tank 7 1.2, tank 7 1.2 +2 @1
      bomber 5 1.7, drone 16 0.5 @1
      warden 7 1.2, mole 8 1 @1, mechanic 3 1.6 +2
      juggernaut 2 4, strider 16 0.42 @1
      jammer 3 2 +1, carrier 5 1.5, phantom 7 1 @1
      commander 1 1, breaker 1 1 +2 @1, rover 16 0.42 +2
      mole 14 0.7, skimmer 16 0.45 @1
      juggernaut 3 3, juggernaut 2 4 +3 @1, mechanic 4 1.4 +2
      bomber 9 1.3, bomber 5 1.8 +2 @1
      rover 30 0.25, warden 10 1 @1
      phantom 12 0.7, phantom 12 0.7 +2 @1
      carrier 8 1.2, tank 13 0.85 @1, jammer 4 1.7 +3
      strider 24 0.28, mole 14 0.7 @1
      juggernaut 5 2.4, bomber 8 1.4 @1, mechanic 4 1.5 +2
      commander 1 1, commander 1 1 +5 @1, gunship 3 5 +2, tank 10 1 +4, phantom 10 1 +6 @1
    `),
  },
  {
    id: "4-3",
    name: "無人工廠",
    hint: "道が交わる中央に、強い砲台と管制塔を集めましょう",
    paths: [
      [
        [4, -1],
        [4, 6],
        [7, 6],
        [7, 2],
        [1, 2],
        [1, 8],
        [6, 8],
        [6, 10],
      ],
    ],
    decor: [
      "RRR...RRC",
      "........R",
      ".........",
      ".........",
      ".....HH..",
      ".........",
      "H........",
      ".........",
      "R.......R",
      "R.......C",
      "RRRCC...R",
    ],
    mood: "steel",
    gold: 370,
    hp: 1.34,
    waveHp: 0.3,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      skimmer 18 0.45
      mole 12 0.8, rover 14 0.45 +3
      phantom 11 0.8
      juggernaut 3 3, mechanic 3 1.6 +2
      bomber 8 1.4, drone 14 0.55 +3
      warden 13 0.85, jammer 3 2 +3
      carrier 9 1.1, strider 16 0.4 +4
      commander 1 1, excavator 1 1 +4, tank 10 1 +1
      rover 46 0.17, mechanic 5 1.3 +2
      phantom 16 0.55, bomber 6 1.6 +4
      juggernaut 6 2.1, jammer 3 2 +3
      mole 20 0.55, skimmer 14 0.5 +4
      warden 16 0.75, mechanic 5 1.3 +2
      tank 22 0.55, bomber 7 1.5 +5
      gunship 3 4, drone 24 0.35 +2
      carrier 13 0.9, phantom 12 0.75 +5
      juggernaut 8 1.9, strider 22 0.33 +4
      commander 2 6, excavator 2 6 +3, jammer 4 1.8 +4, warden 8 1.2 +6
    `),
  },
  {
    id: "4-4",
    name: "三方の門",
    hint: "3つの入口から総攻撃が来ます。必殺技を順番に回しましょう",
    paths: [
      [
        [1, -1],
        [1, 3],
        [3, 3],
        [3, 6],
        [4, 6],
        [4, 10],
      ],
      [
        [7, -1],
        [7, 3],
        [5, 3],
        [5, 6],
        [4, 6],
        [4, 10],
      ],
      [
        [-1, 5],
        [1, 5],
        [1, 8],
        [4, 8],
        [4, 10],
      ],
    ],
    decor: [
      "....R....",
      "...R.....",
      ".........",
      ".........",
      ".........",
      "........R",
      ".......CR",
      "......HR.",
      ".......R.",
      ".....H.RR",
      "RRR...R.C",
    ],
    mood: "volt",
    gold: 400,
    hp: 0.64,
    waveHp: 0.3,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 14 0.5, rover 14 0.5 @1
      skimmer 10 0.7, phantom 6 1.1 @1, rover 6 1.3 +3 @2
      tank 8 1.1, warden 7 1.2 @1
      bomber 7 1.5, drone 16 0.5 @1
      mole 9 0.9, juggernaut 2 4 @1, strider 6 1.2 +4 @2
      jammer 3 2 +1, carrier 5 1.5, carrier 5 1.5 @1
      phantom 10 0.8, skimmer 14 0.5 @1, mechanic 3 1.6 +2
      commander 1 1, breaker 1 1 +3 @1, mole 5 1.4 +4 @2
      rover 30 0.25, rover 30 0.25 @1
      juggernaut 3 3, juggernaut 3 3 +1 @1, mechanic 4 1.4 +2 @1
      bomber 10 1.2, warden 9 1 @1, strider 9 0.9 +4 @2
      tank 13 0.8, tank 13 0.8 @1, jammer 3 2 +3
      mole 16 0.6, phantom 14 0.65 @1
      carrier 8 1.1, drone 26 0.32 @1, tank 5 1.6 +4 @2
      strider 26 0.26, skimmer 22 0.36 @1, bomber 6 1.7 +4
      juggernaut 5 2.3, juggernaut 5 2.3 +1 @1, jammer 4 1.8 +3 @1
      warden 14 0.8, phantom 14 0.65 @1, mole 7 1.2 +4 @2
      commander 1 1, commander 1 1 +4 @1, excavator 2 6 +2, gunship 3 5 +4 @1, ram 1 1 +8 @2
    `),
  },
  {
    id: "4-5",
    name: "オーバーロード",
    hint: "最終決戦。バリアを張るボスには、手数のある砲台と電磁パルスを",
    paths: [
      [
        [1, -1],
        [1, 7],
        [3, 7],
        [3, 1],
        [5, 1],
        [5, 7],
        [7, 7],
        [7, 9],
        [4, 9],
        [4, 10],
      ],
    ],
    decor: [
      "......RRR",
      ".........",
      ".......R.",
      "......HR.",
      ".......CR",
      ".......CR",
      ".........",
      ".........",
      "H.......H",
      ".CR......",
      "R.R......",
    ],
    mood: "core",
    gold: 420,
    hp: 1.32,
    waveHp: 0.3,
    towers: ["gun", "howitzer", "cooler", "coil", "launcher", "flamer", "lance", "relay"],
    skills: ["strike", "pulse", "overdrive"],
    waves: waves(`
      rover 28 0.3
      phantom 10 0.85, strider 12 0.5 +3
      tank 14 0.8, mechanic 3 1.6 +2
      bomber 9 1.3, drone 12 0.6 +3
      juggernaut 4 2.6, jammer 2 2.5 +3
      warden 14 0.8, skimmer 12 0.6 +4
      mole 16 0.65, mechanic 4 1.4 +2
      commander 1 1, breaker 1 1 +4, rover 20 0.36 +1
      carrier 12 0.95, jammer 3 2 +3
      phantom 18 0.5, drone 16 0.5 +4
      juggernaut 7 2, mechanic 5 1.3 +2
      rover 50 0.15, bomber 7 1.5 +3
      excavator 2 5, gunship 2 5 +3, mole 10 0.9 +4
      tank 24 0.5, warden 10 1 +4
      skimmer 30 0.28, phantom 12 0.75 +4
      bomber 14 0.9, jammer 5 1.6 +2
      fortress 1 1, carrier 8 1.4 +3, mechanic 4 1.6 +4
      juggernaut 10 1.7, strider 24 0.3 +4
      commander 2 5, breaker 2 5 +3, tank 12 0.9 +5
      overlord 1 1 +2, juggernaut 4 4 +5, bomber 6 2.5 +12, warden 8 1.6 +18
    `),
  },
];
