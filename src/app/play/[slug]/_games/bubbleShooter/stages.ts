// バブルシューターの面。用意した面を順に遊び、そのあとはランダムな面が続く。
// 1文字が1マス（R 赤・Y 黄・G 緑・B 青・P 紫・O 橙・. なし）。偶数の段（0 始まり）は 10 文字、奇数の段は半個ずらして 9 文字。
// どの玉も天井までつながっている必要がある（つながっていない玉は始めから落ちてしまう）
import { COLS, MISS_LIMIT } from "@/app/play/[slug]/_games/bubbleShooter/constants";

export const COLOR_LETTERS = "RYGBPO";

export type StageDefinition = { name: string; rows: string[] };

export const STAGES: StageDefinition[] = [
  {
    name: "はじめの一歩",
    rows: ["RRYYBBGGRR", "RYYBBGGRR", "GGBBYYRRGG", "GBBYYRRGG", "YYRRGGBBYY"],
  },
  {
    name: "うけざら",
    rows: ["BBBBRRBBBB", "BBBRYRBBB", "GGGYYYYGGG", "GGRRRRRGG", "YY.BBBB.YY", "Y..GGG..Y"],
  },
  {
    name: "むらさき登場",
    rows: ["PPRRYYGGPP", "PRRGYYGGP", "BBGGPPBBRR", "BYYPPBBRR", "YY.BBRR.PP", "Y..BRR..P"],
  },
  {
    name: "ぶらさがり",
    rows: ["....RR....", "...RBR...", "..GGGGGG..", ".YGGPGGY.", "BYYGPPGYYB", "BBYPRPYBB", "PBBRRRRBBP", "PP.YYY.PP"],
  },
  {
    name: "しまもよう",
    rows: ["RRGGBBYYPP", "RGGBBYYPP", "PPYYRRGGBB", "PYYRRGGBB", "BBRRPPYYGG", "BRRPPYYGG", "GGPPBBRRYY", "GPPBBRRYY"],
  },
  {
    name: "オレンジのダイヤ",
    rows: ["OOOOYYOOOO", "OOOYRYOOO", "GGGYRRYGGG", "GGYRBRYGG", "PPYRBBRYPP", "PPYRBRYPP", "BBBYRRYBBB", "BBBYYYBBB"],
  },
  {
    name: "ふたつの柱",
    rows: [
      "BBB....BBB",
      "BRR...RRB",
      "YRRO..ORRY",
      "YGGOOOOGG",
      "PPGGOOGGPP",
      "PBBGOGBBP",
      "RRBBYYBBRR",
      "RR.BYB.RR",
      "...BBBB...",
    ],
  },
  {
    name: "いろとりどり",
    rows: [
      "RRYYGGBBPP",
      "OORRYYGGB",
      "BBPPOORRYY",
      "GBBPPOORR",
      "YYGGBBPPOO",
      "RYYGGBBPP",
      "OORRYYGGBB",
      "PPOORRYYG",
      "..BBPPOO..",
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

// ランダムな面の段数。4面ごとに1段ずつ増やす（10段まで）
export function randomRowsOf(stage: number): number {
  return Math.min(10, 7 + Math.floor((stage - STAGES.length - 1) / 4));
}

export function rowLength(row: number): number {
  return row % 2 === 0 ? COLS : COLS - 1;
}
