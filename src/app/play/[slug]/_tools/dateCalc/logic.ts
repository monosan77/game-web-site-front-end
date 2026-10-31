// 日数の計算（React 非依存）。
// 日付は "YYYY-MM-DD"（<input type="date"> の値と同じ形）で扱い、時差や夏時間の影響を受けないよう、UTC の日数に直して計算する

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// "YYYY-MM-DD" → 1970-01-01 からの日数（正しくない日付なら null）
export function toDayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(y, m - 1, d);
  const date = new Date(time);
  // 2月30日のような存在しない日付は、繰り上がって別の日になるので弾く
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return Math.round(time / DAY_MS);
}

export function fromDayNumber(day: number): string {
  const date = new Date(day * DAY_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

// 今日（この端末の日付）
export function today(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// 2つの日付の間の日数。end が start より前ならマイナス。
// includeStart: 当日（始まりの日）も1日として数える（1日〜3日を「3日間」とする）
export function daysBetween(start: string, end: string, includeStart: boolean): number | null {
  const a = toDayNumber(start);
  const b = toDayNumber(end);
  if (a === null || b === null) return null;
  const diff = b - a;
  if (!includeStart) return diff;
  return diff >= 0 ? diff + 1 : diff - 1;
}

// base から days 日後（マイナスなら前）の日付。
// includeStart: 基準の日を1日目として数える（1日から3日間 → 3日まで）
export function addDays(base: string, days: number, includeStart: boolean): string | null {
  const a = toDayNumber(base);
  if (a === null) return null;
  const shift = includeStart && days !== 0 ? days - Math.sign(days) : days;
  return fromDayNumber(a + shift);
}

// "2026年12月25日（金）"
export function formatDate(value: string): string {
  const day = toDayNumber(value);
  if (day === null) return "";
  const [y, m, d] = value.split("-").map(Number);
  // 1970-01-01 は木曜日
  const weekday = WEEKDAYS[(((day + 4) % 7) + 7) % 7];
  return `${y}年${m}月${d}日（${weekday}）`;
}

// "5週と3日"（7日未満は null）
export function formatWeeks(days: number): string | null {
  const abs = Math.abs(days);
  if (abs < 7) return null;
  const weeks = Math.floor(abs / 7);
  const rest = abs % 7;
  return rest === 0 ? `ちょうど${weeks}週` : `${weeks}週と${rest}日`;
}
