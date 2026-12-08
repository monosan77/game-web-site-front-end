// バブルシューターの面。用意した面を順に遊び、そのあとはランダムな面が続く。
// 1文字が1マス（R 赤・Y 黄・G 緑・B 青・P 紫・O 橙・. なし）。偶数の段（0 始まり）は 8 文字、奇数の段は半個ずらして 7 文字。
// どの玉も天井までつながっている必要がある（つながっていない玉は始めから落ちてしまう）
import { COLS, MISS_LIMIT } from "@/app/play/[slug]/_games/bubbleShooter/constants";

export const COLOR_LETTERS = "RYGBPO";

export type StageDefinition = { name: string; rows: string[] };

export const STAGES: StageDefinition[] = [
  {
    name: "はじめの一歩",
    rows: ["RRYYBBGG", "RYYBBGG", "GGBBYYRR", "GBBYYRR"],
  },
  {
    name: "うけざら",
    rows: ["BBBRRBBB", "BBRYRBB", "GGYYYYGG", "GGRRRGG", "..BBBB.."],
  },
  {
    name: "むらさき登場",
    rows: ["PPRRYYPP", "PRRGYYP", "BBGGGGBB", "BYYPRRB", "YY.BB.RR"],
  },
  {
    name: "ぶらさがり",
    rows: ["...RR...", "..RBR..", "..GGGGG.", ".YGPGY.", "BYYPPYYB", "BBPRPBB"],
  },
  {
    name: "しまもよう",
    rows: ["RRGGBBYY", "RGGPBBY", "PPYYRRGG", "PYYBRRG", "BBRRPPYY", "BRRGPPY"],
  },
  {
    name: "オレンジのダイヤ",
    rows: ["OOOYYOOO", "OOYRYOO", "GGYRRYGG", "GYRBRYG", "PPYRRYPP", "PPYYYPP"],
  },
  {
    name: "ふたつの柱",
    rows: ["BB....BB", "BR...RB", "YRR..RRY", "YGGOGGY", "PPGOOGPP", "PBBOBBP", "..BBBB.."],
  },
  {
    name: "いろとりどり",
    rows: ["RRYYGGBB", "PPOORRY", "BBGGYYOO", "OPPBBGG", "YYRROOPP", "GYYRROO", "..BBPP.."],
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

// ランダムな面の段数。4面ごとに1段ずつ増やす（7段まで）
export function randomRowsOf(stage: number): number {
  return Math.min(7, 5 + Math.floor((stage - STAGES.length - 1) / 4));
}

export function rowLength(row: number): number {
  return row % 2 === 0 ? COLS : COLS - 1;
}
