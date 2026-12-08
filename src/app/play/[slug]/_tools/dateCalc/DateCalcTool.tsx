"use client";

import { useState, type ReactNode } from "react";
import { CalendarDays, CalendarPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { addDays, daysBetween, formatDate, formatWeeks, today } from "@/app/play/[slug]/_tools/dateCalc/logic";

type Tab = "between" | "after";
type Direction = "after" | "before";

const STORAGE_KEYS = { tab: "playhub:date-calc:tab", include: "playhub:date-calc:include" };
// 「◯日後・◯日前」の日数のボタンと、入力できる上限
const QUICK_DAYS = [7, 30, 100, 365];
const MAX_DAYS = 100_000;

const TABS: { value: Tab; label: string; Icon: typeof CalendarDays }[] = [
  { value: "between", label: "日付の間の日数", Icon: CalendarDays },
  { value: "after", label: "◯日後・◯日前", Icon: CalendarPlus },
];

function format(n: number): string {
  return n.toLocaleString("ja-JP");
}

// 日付の入力（スマホではカレンダーが開く）と「今日」ボタン
function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const todayValue = today();
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-bold text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-base font-bold text-foreground tabular-nums"
        />
        <button
          type="button"
          onClick={() => onChange(todayValue)}
          disabled={value === todayValue}
          className="shrink-0 rounded-xl border border-border px-3 py-2 text-sm font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          今日
        </button>
      </span>
    </label>
  );
}

function IncludeToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-bold text-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  );
}

function ResultBox({ children }: { children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      className="flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-2xl bg-primary/5 p-5 text-center"
    >
      {children}
    </section>
  );
}

function BetweenPanel({ include, onIncludeChange }: { include: boolean; onIncludeChange: (v: boolean) => void }) {
  const [start, setStart] = useState(() => today());
  const [end, setEnd] = useState(() => today());
  const days = daysBetween(start, end, include);
  const weeks = days !== null ? formatWeeks(days) : null;

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <DateField label="はじめの日" value={start} onChange={setStart} />
        <DateField label="おわりの日" value={end} onChange={setEnd} />
        <IncludeToggle checked={include} label="はじめの日も1日として数える" onChange={onIncludeChange} />
      </section>
      <ResultBox>
        {days === null ? (
          <p className="text-sm font-bold text-muted-foreground">日付を2つ選んでください</p>
        ) : (
          <>
            <p className="flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold tabular-nums">{format(Math.abs(days))}</span>
              <span className="text-lg font-bold text-muted-foreground">
                {days < 0 ? "日前" : include ? "日間" : "日"}
              </span>
            </p>
            {weeks && <p className="text-sm font-bold text-muted-foreground">（{weeks}）</p>}
            <p className="text-xs text-muted-foreground">
              {formatDate(start)} → {formatDate(end)}
            </p>
          </>
        )}
      </ResultBox>
    </div>
  );
}

function AfterPanel({ include, onIncludeChange }: { include: boolean; onIncludeChange: (v: boolean) => void }) {
  const [base, setBase] = useState(() => today());
  const [days, setDays] = useState(30);
  const [direction, setDirection] = useState<Direction>("after");
  const result = addDays(base, direction === "after" ? days : -days, include);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <DateField label="基準の日" value={base} onChange={setBase} />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold text-muted-foreground">日数</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              aria-label="日数"
              value={days > 0 ? String(days) : ""}
              placeholder="0"
              onChange={(e) => setDays(Math.min(MAX_DAYS, Number(e.target.value.replace(/\D/g, ""))))}
              className="w-28 rounded-xl border border-border bg-background px-3 py-2 text-right text-base font-bold text-foreground tabular-nums"
            />
            <span className="text-sm font-bold text-muted-foreground">日</span>
            <div role="radiogroup" aria-label="後か前か" className="flex rounded-full bg-slate-200 p-0.5">
              {(["after", "before"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={direction === value}
                  onClick={() => setDirection(value)}
                  className={cn(
                    "rounded-full px-4 py-1 text-sm font-bold transition-colors",
                    direction === value ? "bg-card text-foreground shadow" : "text-muted-foreground",
                  )}
                >
                  {value === "after" ? "後" : "前"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DAYS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDays(n)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-bold transition-colors",
                  days === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                {n}日
              </button>
            ))}
          </div>
        </div>
        <IncludeToggle checked={include} label="基準の日を1日目として数える" onChange={onIncludeChange} />
      </section>
      <ResultBox>
        {result === null ? (
          <p className="text-sm font-bold text-muted-foreground">基準の日を選んでください</p>
        ) : (
          <>
            <p className="text-xs font-bold text-muted-foreground">
              {formatDate(base)}の{format(days)}日{direction === "after" ? "後" : "前"}は
            </p>
            <p className="text-3xl font-extrabold tabular-nums sm:text-4xl">{formatDate(result)}</p>
          </>
        )}
      </ResultBox>
    </div>
  );
}

export function DateCalcTool() {
  const [tab, setTab] = useStoredState<Tab>(STORAGE_KEYS.tab, "between");
  const [include, setInclude] = useStoredState<boolean>(STORAGE_KEYS.include, false);

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="計算の切り替え" className="flex rounded-full bg-slate-200 p-1">
        {TABS.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-colors",
              tab === value ? "bg-card text-foreground shadow" : "text-muted-foreground",
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "between" ? (
          <BetweenPanel include={include} onIncludeChange={setInclude} />
        ) : (
          <AfterPanel include={include} onIncludeChange={setInclude} />
        )}
      </div>
    </div>
  );
}
