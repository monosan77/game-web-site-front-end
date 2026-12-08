// バブルシューターの面。用意した面を順に遊び、そのあとはランダムな面が続く。
// 1文字が1マス（R 赤・Y 黄・G 緑・B 青・P 紫・O 橙・. なし）。偶数の段（0 始まり）は 12 文字、奇数の段は半個ずらして 11 文字。
// どの玉も天井までつながっている必要がある（つながっていない玉は始めから落ちてしまう）
import { COLS, MISS_LIMIT } from "@/app/play/[slug]/_games/bubbleShooter/constants";

export const COLOR_LETTERS = "RYGBPO";

export type StageDefinition = { name: string; rows: string[] };

export const STAGES: StageDefinition[] = [
  {
    name: "はじめの一歩",
    rows: ["RRRYYYBBBGGG", "RRYYYBBBGGG", "GGGBBBYYYRRR", "GGBBBYYYRRR", "YYYRRRGGGBBB", "YYRRRGGGBBB"],
  },
  {
    name: "うけざら",
    rows: ["BBBBBRRBBBBB", "BBBBRYRBBBB", "GGGGYYYYGGGG", "GGGRRRRRGGG", "YYY.BBBB.YYY", "YY..GGGG.YY", "Y...RRRR...Y"],
  },
  {
    name: "むらさき登場",
    rows: ["PPRRRYYYGGPP", "PRRGYYYGGPP", "BBGGGPPBBRRR", "BYYPPPBBRRR", "YYY.BBRR.PPP", "YY..BRR..PP", "G...YYYY...G"],
  },
  {
    name: "ぶらさがり",
    rows: [
      ".....RR.....",
      "....RBR....",
      "...GGGGGG...",
      "..YGGPGGY..",
      ".BYYGPPGYYB.",
      "BBYYPRPYYBB",
      "PPBBRRRRBBPP",
      "PPBYYRYYBPP",
      "GG.YYBBYY.GG",
      "G..PP.PP..G",
    ],
  },
  {
    name: "しまもよう",
    rows: [
      "RRGGBBYYPPRR",
      "RGGBBYYPPRR",
      "PPYYRRGGBBPP",
      "PYYRRGGBBPP",
      "BBRRPPYYGGBB",
      "BRRPPYYGGBB",
      "GGPPBBRRYYGG",
      "GPPBBRRYYGG",
      "YYBBGGPPRRYY",
      "YBBGGPPRRYY",
    ],
  },
  {
    name: "オレンジのダイヤ",
    rows: [
      "OOOOOYYOOOOO",
      "OOOOYRYOOOO",
      "GGGGYRRYGGGG",
      "GGGYRBRYGGG",
      "PPPYRBBRYPPP",
      "PPYRBOBRYPP",
      "BBBYRBBRYBBB",
      "BBBYRBRYBBB",
      "RRRRYRRYRRRR",
      "RRRRYYYRRRR",
    ],
  },
  {
    name: "ふたつの柱",
    rows: [
      "BBBB....BBBB",
      "BRRR...RRRB",
      "YRRRO..ORRRY",
      "YGGGOOOOGGY",
      "PPGGOOOOGGPP",
      "PBBGOOOGBBP",
      "RRBBGYYGBBRR",
      "RRBBYYYBBRR",
      "OORR.YY.RROO",
      "OO..BYB..OO",
      "....BBBB....",
    ],
  },
  {
    name: "いろとりどり",
    rows: [
      "RRYYGGBBPPOO",
      "OORRYYGGBBP",
      "PPOORRYYGGBB",
      "BPPOORRYYGG",
      "GGBBPPOORRYY",
      "YGGBBPPOORR",
      "RRYYGGBBPPOO",
      "OORRYYGGBBP",
      "PPOORRYYGGBB",
      "BPPOORRYYGG",
      "...BBPPOO...",
    ],
  },
];

// 面ごとの色の数（盤面にない色も含め、この面で撃つ玉に出てくる色）
export function colorCountOf(stage: number): number {
  const definition = STAGES[stage - 1];
  if (!definition) return COLOR_LETTERS.length;
  let max = 0;
  for (const row of definition.rows) {
    for (const letter of row) max = Math.max(max, COLOR_LETTERS.indexOf(letter) + 1);
  }
  return max;
}

// 天井が下がるまでの、消せない玉の回数。エンドレスでは5面ごとに1回ずつ減らす（3回まで）
export function missLimitOf(stage: number): number {
  if (stage <= STAGES.length) return MISS_LIMIT;
  return Math.max(3, MISS_LIMIT - Math.floor((stage - STAGES.length - 1) / 5));
}

// ランダムな面の段数。4面ごとに1段ずつ増やす（12段まで）
export function randomRowsOf(stage: number): number {
  return Math.min(12, 8 + Math.floor((stage - STAGES.length - 1) / 4));
}

export function rowLength(row: number): number {
  return row % 2 === 0 ? COLS : COLS - 1;
}
