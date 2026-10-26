// 割り勘の計算（React 非依存）。
// 1人あたりの額は端数の単位で切り上げる（足りなくならないように）。集めすぎた分は「余り」として出す。
// 多めに払う人・少なめに払う人は、普通の人との「差額」で決める（「部長は千円多めで」という決め方に合わせる）

export type SplitInput = {
  total: number;
  people: number;
  unit: number;
  // 多め・少なめに払う人の人数と、普通の人との差額（円。差を付けないときは 0 人）
  more: { count: number; diff: number };
  less: { count: number; diff: number };
};

export type SplitGroup = { kind: "normal" | "more" | "less"; count: number; amount: number };

export type SplitResult = {
  groups: SplitGroup[];
  // 集める合計と、合計金額との差（余り。0 以上）
  collected: number;
  surplus: number;
};

// 普通に払う人の人数（多め・少なめの人を除く）
export function normalCount(input: Pick<SplitInput, "people" | "more" | "less">): number {
  return input.people - input.more.count - input.less.count;
}

function roundUp(value: number, unit: number): number {
  return Math.ceil(value / unit - 1e-9) * unit;
}

// 差額を動かす刻み。1円・10円単位のときも、100円ずつ動かせるようにする（どの単位でも、単位の倍数になる）
export function diffStep(unit: number): number {
  return Math.max(unit, 100);
}

// 単位を変えたときに、差額を新しい刻みに合わせる（切り上げ。0 にはしない）
export function snapDiff(diff: number, unit: number): number {
  const step = diffStep(unit);
  return Math.max(step, Math.ceil(diff / step) * step);
}

export function splitBill(input: SplitInput): SplitResult {
  const { total, people, unit, more, less } = input;
  // 普通の人の額。差額の分を合計から除いて（足して）から人数で割る
  const base = (total - more.count * more.diff + less.count * less.diff) / people;
  const normalAmount = Math.max(0, roundUp(base, unit));

  const groups: SplitGroup[] = [
    { kind: "normal" as const, count: normalCount(input), amount: normalAmount },
    { kind: "more" as const, count: more.count, amount: normalAmount + more.diff },
    // 少なめの人は 0 円より下にしない
    { kind: "less" as const, count: less.count, amount: Math.max(0, normalAmount - less.diff) },
  ].filter((group) => group.count > 0);

  const collected = groups.reduce((acc, group) => acc + group.count * group.amount, 0);
  return { groups, collected, surplus: collected - total };
}

export function formatYen(value: number): string {
  return `${value.toLocaleString("ja-JP")}円`;
}

// 入力欄の文字から金額を取り出す（数字以外は無視。全角数字も受け付ける）
export function parseAmount(text: string, max: number): number {
  const digits = text.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, "");
  return digits ? Math.min(Number(digits), max) : 0;
}

const GROUP_LABELS: Record<SplitGroup["kind"], string> = { normal: "普通の人", more: "多めの人", less: "少なめの人" };

// 表示の名前。差を付けていない（普通の人だけの）ときは「1人あたり」
export function groupLabel(kind: SplitGroup["kind"], onlyNormal: boolean): string {
  return onlyNormal ? "1人あたり" : GROUP_LABELS[kind];
}

// コピー用のテキスト（LINE などに貼れる形）
export function resultText(input: SplitInput, result: SplitResult): string {
  const onlyNormal = result.groups.length === 1;
  const lines = [`合計 ${formatYen(input.total)}を${input.people}人で割り勘`];
  for (const group of result.groups) {
    const label = onlyNormal ? "1人" : `${groupLabel(group.kind, false)}（${group.count}人）`;
    lines.push(`${label} ${formatYen(group.amount)}`);
  }
  if (result.surplus > 0) lines.push(`（${formatYen(result.surplus)}余ります）`);
  return lines.join("\n");
}
