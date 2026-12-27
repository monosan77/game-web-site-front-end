// 和暦・西暦・年齢・干支の計算（React 非依存）。
// 年単位で変換する。元号が変わった年（例: 2019年）は、前後どちらの元号でも表せるので両方を返す

// short: 書類などで使うアルファベットの略号。startMonth / startDay: 元号が始まった月日（明治は慣例で1月1日から数える）
export type Era = {
  name: string;
  short: string;
  start: number;
  startMonth: number;
  startDay: number;
  last: number | null;
};

// 元号と、元年の西暦・最後の年（今の元号は null）
export const ERAS: Era[] = [
  { name: "明治", short: "M", start: 1868, startMonth: 1, startDay: 1, last: 1912 },
  { name: "大正", short: "T", start: 1912, startMonth: 7, startDay: 30, last: 1926 },
  { name: "昭和", short: "S", start: 1926, startMonth: 12, startDay: 25, last: 1989 },
  { name: "平成", short: "H", start: 1989, startMonth: 1, startDay: 8, last: 2019 },
  { name: "令和", short: "R", start: 2019, startMonth: 5, startDay: 1, last: null },
];

export type WarekiPart = { era: Era; year: number; label: string; short: string };

function part(era: Era, year: number): WarekiPart {
  const n = year - era.start + 1;
  return { era, year: n, label: `${era.name}${n === 1 ? "元年" : `${n}年`}`, short: `${era.short}${n}` };
}

// 西暦 → 和暦の各表し方（元号が変わった年は2つ）。略号（H12 など）も付ける
export function toWarekiParts(year: number): WarekiPart[] {
  if (year < MIN_YEAR || year > MAX_YEAR) return [];
  return ERAS.filter((era) => year >= era.start && (era.last === null || year <= era.last)).map((era) =>
    part(era, year),
  );
}

// 日付まで分かっているときの和暦（1つに決まる）。例: 2019年4月1日 → 平成31年、2019年5月1日 → 令和元年
export function toWarekiOn(year: number, month: number, day: number): WarekiPart | null {
  const candidates = toWarekiParts(year);
  if (candidates.length === 0) return null;
  const date = month * 100 + day;
  // 後の元号から見て、その日がもう始まっていればそちら
  for (let i = candidates.length - 1; i >= 0; i--) {
    const era = candidates[i].era;
    if (year > era.start || date >= era.startMonth * 100 + era.startDay) return candidates[i];
  }
  return candidates[0];
}

// 早見表に載せる最初の年（昭和元年）
export const TABLE_FROM = 1926;

// 扱う西暦の範囲（明治元年から、少し先まで）
export const MIN_YEAR = 1868;
export const MAX_YEAR = 2100;

const ETO = [
  "子（ね）",
  "丑（うし）",
  "寅（とら）",
  "卯（う）",
  "辰（たつ）",
  "巳（み）",
  "午（うま）",
  "未（ひつじ）",
  "申（さる）",
  "酉（とり）",
  "戌（いぬ）",
  "亥（い）",
];

// 西暦 → 和暦（元号が変わった年は2つ。範囲外は空）
export function toWareki(year: number): string[] {
  return toWarekiParts(year).map((p) => p.label);
}

// 元号の年として入れられる最大の数（今の元号は MAX_YEAR まで）
export function maxEraYear(era: Era): number {
  return (era.last ?? MAX_YEAR) - era.start + 1;
}

// 和暦 → 西暦（範囲外なら null）
export function fromWareki(eraName: string, eraYear: number): number | null {
  const era = ERAS.find((e) => e.name === eraName);
  if (!era || !Number.isInteger(eraYear) || eraYear < 1 || eraYear > maxEraYear(era)) return null;
  return era.start + eraYear - 1;
}

export function eto(year: number): string {
  return ETO[(((year - 4) % 12) + 12) % 12];
}

export type SchoolEvent = { label: string; year: number; month: 3 | 4 };

// 学歴の年（履歴書用）。4月2日〜12月31日生まれは、生まれた年の7年後の4月に小学校へ入学する。
// 早生まれ（1月1日〜4月1日生まれ）は、同じ年に生まれた人より1年早い（6年後の4月）
export function schoolEvents(birthYear: number, early: boolean): SchoolEvent[] {
  const entry = birthYear + (early ? 6 : 7);
  return [
    { label: "小学校 入学", year: entry, month: 4 },
    { label: "小学校 卒業", year: entry + 6, month: 3 },
    { label: "中学校 入学", year: entry + 6, month: 4 },
    { label: "中学校 卒業", year: entry + 9, month: 3 },
    { label: "高校 入学", year: entry + 9, month: 4 },
    { label: "高校 卒業", year: entry + 12, month: 3 },
    { label: "大学 入学", year: entry + 12, month: 4 },
    { label: "大学 卒業（4年制）", year: entry + 16, month: 3 },
  ];
}

// その年に生まれた人の、今年の年齢（誕生日のあと / 前）。生まれる前の年なら null
export function ages(birthYear: number, currentYear: number): { after: number; before: number } | null {
  const after = currentYear - birthYear;
  if (after < 0) return null;
  return { after, before: Math.max(0, after - 1) };
}
