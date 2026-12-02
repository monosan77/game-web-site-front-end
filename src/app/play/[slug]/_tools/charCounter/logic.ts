// 文字数の数え方（React 非依存）

// 原稿用紙（400字詰め）: 1行の文字数と、1枚の行数
export const MANUSCRIPT_COLUMNS = 20;
export const MANUSCRIPT_ROWS = 20;

// 改行コードをそろえる（Windows の \r\n も1文字の改行として数える）
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("ja", { granularity: "grapheme" }) : null;

// 見た目の1文字ずつに分ける（絵文字や「が」の濁点の組み合わせも1文字）
export function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
  return Array.from(text);
}

export type CharStats = {
  // 空白・改行を含む文字数
  total: number;
  // 空白（全角・半角・タブ）と改行を除いた文字数
  withoutSpaces: number;
  // 原稿用紙に書いたときの行数と、枚数・最後の1枚の行数
  manuscriptLines: number;
  manuscriptPages: number;
  manuscriptRest: number;
};

// 原稿用紙の行数。段落（改行）ごとに新しい行から書き始める。空の段落も1行使う（字下げや禁則は考えない）
export function manuscriptLineCount(text: string): number {
  if (text === "") return 0;
  return text
    .split("\n")
    .reduce((sum, paragraph) => sum + Math.max(1, Math.ceil(graphemes(paragraph).length / MANUSCRIPT_COLUMNS)), 0);
}

export function countChars(input: string): CharStats {
  const text = normalizeNewlines(input);
  const chars = graphemes(text);
  const manuscriptLines = manuscriptLineCount(text);
  return {
    total: chars.length,
    withoutSpaces: chars.filter((c) => !/^[\s　]+$/.test(c)).length,
    manuscriptLines,
    manuscriptPages: Math.floor(manuscriptLines / MANUSCRIPT_ROWS),
    manuscriptRest: manuscriptLines % MANUSCRIPT_ROWS,
  };
}

// max: ◯字以内（エントリーシート・応募書類・広告など） / min: ◯字以上（レポートなど）
export type LimitMode = "max" | "min";

export type LimitStatus = {
  // 条件を満たしているか（以内なら超えていない、以上なら届いている）
  ok: boolean;
  message: string;
  // バーの長さ（指定文字数に対する割合。1 を超えることもある）
  ratio: number;
};

export function limitStatus(count: number, limit: number, mode: LimitMode): LimitStatus {
  const ratio = count / limit;
  const diff = limit - count;
  if (mode === "max") {
    return diff >= 0
      ? { ok: true, message: `あと${diff.toLocaleString("ja-JP")}文字書けます`, ratio }
      : { ok: false, message: `${(-diff).toLocaleString("ja-JP")}文字オーバー`, ratio };
  }
  return diff <= 0
    ? { ok: true, message: `達成！（+${(-diff).toLocaleString("ja-JP")}文字）`, ratio }
    : { ok: false, message: `あと${diff.toLocaleString("ja-JP")}文字`, ratio };
}

// 原稿用紙の表示（例: 「2枚と5行」「3枚ちょうど」「12行」）
export function formatManuscript(stats: Pick<CharStats, "manuscriptPages" | "manuscriptRest">): string {
  const { manuscriptPages: pages, manuscriptRest: rest } = stats;
  if (pages === 0) return `${rest}行`;
  if (rest === 0) return `${pages}枚ちょうど`;
  return `${pages}枚と${rest}行`;
}
