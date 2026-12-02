"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_tools/useStoredState";
import { Stepper } from "@/app/play/[slug]/_tools/Stepper";
import {
  DEFAULT_LESS_DIFF,
  DEFAULT_MORE_DIFF,
  MAX_DIFF,
  MAX_TOTAL,
  PEOPLE_RANGE,
  ROUNDING_UNITS,
  STORAGE_KEY,
} from "@/app/play/[slug]/_tools/warikan/constants";
import {
  diffStep,
  formatYen,
  groupLabel,
  normalCount,
  parseAmount,
  resultText,
  snapDiff,
  splitBill,
  type SplitInput,
} from "@/app/play/[slug]/_tools/warikan/logic";

type WarikanSettings = SplitInput & { tiered: boolean };

const DEFAULT_SETTINGS: WarikanSettings = {
  total: 0,
  people: 4,
  unit: 100,
  more: { count: 0, diff: DEFAULT_MORE_DIFF },
  less: { count: 0, diff: DEFAULT_LESS_DIFF },
  tiered: false,
};

type Tier = { count?: number; diff?: number };

// 保存した設定を読み込む。以前の形式（倍率で決めていたころ）には差額がないので、最初の値で補う
function normalize(
  stored: Partial<Omit<WarikanSettings, "more" | "less">> & { more?: Tier; less?: Tier },
): WarikanSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    more: { count: stored.more?.count ?? 0, diff: stored.more?.diff ?? DEFAULT_MORE_DIFF },
    less: { count: stored.less?.count ?? 0, diff: stored.less?.diff ?? DEFAULT_LESS_DIFF },
  };
}

const COPIED_MS = 2000;

// 選択肢を横に並べたボタン
function Segmented<T extends string | number>({
  label,
  options,
  value,
  format,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  format: (option: T) => string;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "rounded-full border px-3 py-1 text-sm font-bold transition-colors",
            value === option
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-foreground hover:bg-muted",
          )}
        >
          {format(option)}
        </button>
      ))}
    </div>
  );
}

export function WarikanTool() {
  const [stored, setSettings] = useStoredState<WarikanSettings>(STORAGE_KEY, DEFAULT_SETTINGS);
  const settings = normalize(stored);
  const update = (patch: Partial<WarikanSettings>) => setSettings((current) => ({ ...normalize(current), ...patch }));
  const step = diffStep(settings.unit);

  // 単位を変えたら、差額も新しい刻みに合わせる
  function changeUnit(unit: number) {
    update({
      unit,
      more: { ...settings.more, diff: snapDiff(settings.more.diff, unit) },
      less: { ...settings.less, diff: snapDiff(settings.less.diff, unit) },
    });
  }

  // 傾斜を付けないときは、多め・少なめの人を 0 人として計算する
  const input: SplitInput = settings.tiered
    ? settings
    : { ...settings, more: { ...settings.more, count: 0 }, less: { ...settings.less, count: 0 } };
  const result = settings.total > 0 ? splitBill(input) : null;
  // 多め・少なめに払う人は、合わせて人数まで
  const maxTier = (other: number) => Math.max(0, settings.people - other);

  const [copiedCount, setCopiedCount] = useState(0);
  useEffect(() => {
    if (copiedCount === 0) return;
    const id = window.setTimeout(() => setCopiedCount(0), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copiedCount]);
  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(resultText(input, result));
      setCopiedCount((n) => n + 1);
    } catch {
      // コピーできない環境では何もしない
    }
  }

  function changePeople(people: number) {
    // 人数を減らしたら、多め・少なめの人数も収まる範囲に減らす
    const more = Math.min(settings.more.count, people);
    const less = Math.min(settings.less.count, people - more);
    update({ people, more: { ...settings.more, count: more }, less: { ...settings.less, count: less } });
  }

  const normal = normalCount(input);

  return (
    <div className="flex flex-col gap-6">
      {/* 合計金額と人数（基本の入力はこの2つだけ） */}
      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-bold text-muted-foreground">合計金額</span>
          <span className="flex items-baseline gap-2 rounded-2xl border border-border bg-background px-4 py-2 focus-within:border-primary">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={settings.total > 0 ? settings.total.toLocaleString("ja-JP") : ""}
              onChange={(e) => update({ total: parseAmount(e.target.value, MAX_TOTAL) })}
              className="min-w-0 flex-1 bg-transparent text-right text-4xl font-extrabold tabular-nums outline-none"
            />
            <span className="text-xl font-bold text-muted-foreground">円</span>
          </span>
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-muted-foreground">人数</span>
          <Stepper
            label="人数"
            value={settings.people}
            min={PEOPLE_RANGE.min}
            max={PEOPLE_RANGE.max}
            unit="人"
            onChange={changePeople}
          />
        </div>
      </section>

      {/* 結果 */}
      <section aria-live="polite" className="flex flex-col gap-3 rounded-2xl bg-primary/5 p-5">
        {result ? (
          <>
            <div className="flex flex-col gap-2">
              {result.groups.map((group) => (
                <div key={group.kind} className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-bold text-muted-foreground">
                    {groupLabel(group.kind, result.groups.length === 1)}
                    {result.groups.length > 1 && <span className="ml-1 tabular-nums">（{group.count}人）</span>}
                  </span>
                  <span className="text-4xl font-extrabold tabular-nums">{formatYen(group.amount)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs font-bold text-muted-foreground tabular-nums">
              <span>
                集める合計 {formatYen(result.collected)}
                {result.surplus > 0 && <span className="ml-1 text-amber-600">（{formatYen(result.surplus)}余り）</span>}
              </span>
              <Button size="sm" variant="outline" onClick={copy}>
                {copiedCount > 0 ? <Check /> : <Copy />}
                {copiedCount > 0 ? "コピーしました" : "コピー"}
              </Button>
            </div>
          </>
        ) : (
          <p className="py-4 text-center text-sm font-bold text-muted-foreground">
            合計金額を入れると、1人あたりを計算します
          </p>
        )}
      </section>

      {/* 端数の単位（この単位で切り上げる） */}
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5">
        <span className="text-sm font-bold text-muted-foreground">何円単位で集める？</span>
        <Segmented
          label="何円単位で集める"
          options={ROUNDING_UNITS}
          value={settings.unit}
          format={(unit) => formatYen(unit)}
          onChange={changeUnit}
        />
        <p className="text-xs text-muted-foreground">
          1人あたりをこの単位で切り上げます。集めすぎた分は「余り」に出ます。
        </p>
      </section>

      {/* 傾斜（任意。開いたときだけ出す） */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <button
          type="button"
          onClick={() => update({ tiered: !settings.tiered })}
          aria-expanded={settings.tiered}
          className="flex items-center justify-between text-sm font-bold text-foreground"
        >
          多めに払う人・少なめに払う人を決める
          <ChevronDown size={18} className={cn("transition-transform", settings.tiered && "rotate-180")} />
        </button>
        {settings.tiered && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-muted-foreground">多めに払う人</span>
                <Stepper
                  label="多めに払う人"
                  value={settings.more.count}
                  min={0}
                  max={maxTier(settings.less.count)}
                  unit="人"
                  onChange={(count) => update({ more: { ...settings.more, count } })}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-muted-foreground">普通の人より</span>
                <Stepper
                  label="多めに払う額"
                  value={settings.more.diff}
                  min={step}
                  max={MAX_DIFF}
                  step={step}
                  unit="円多く"
                  format={(diff) => `+${diff.toLocaleString("ja-JP")}`}
                  onChange={(diff) => update({ more: { ...settings.more, diff } })}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-muted-foreground">少なめに払う人</span>
                <Stepper
                  label="少なめに払う人"
                  value={settings.less.count}
                  min={0}
                  max={maxTier(settings.more.count)}
                  unit="人"
                  onChange={(count) => update({ less: { ...settings.less, count } })}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-muted-foreground">普通の人より</span>
                <Stepper
                  label="少なめに払う額"
                  value={settings.less.diff}
                  min={step}
                  max={MAX_DIFF}
                  step={step}
                  unit="円少なく"
                  format={(diff) => `−${diff.toLocaleString("ja-JP")}`}
                  onChange={(diff) => update({ less: { ...settings.less, diff } })}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">普通に払う人は {normal}人です。</p>
          </div>
        )}
      </section>
    </div>
  );
}
