"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import {
  ERAS,
  MAX_YEAR,
  MIN_YEAR,
  TABLE_FROM,
  ages,
  eto,
  fromWareki,
  maxEraYear,
  schoolEvents,
  toWareki,
  toWarekiOn,
  toWarekiParts,
} from "@/utils/wareki";

const SEIREKI = "西暦";
// 入力の選択肢（新しい元号から）
const CALENDARS = [SEIREKI, ...ERAS.map((era) => era.name).reverse()];
const COPIED_MS = 1500;
const SCHOOL_STORAGE_KEY = "playhub:wareki:school";

// 入れた年を西暦にする。範囲外なら、入れられる範囲を案内する
function resolveYear(calendar: string, value: number): { year: number | null; hint: string } {
  if (calendar === SEIREKI) {
    const ok = value >= MIN_YEAR && value <= MAX_YEAR;
    return { year: ok ? value : null, hint: `西暦は${MIN_YEAR}〜${MAX_YEAR}年で入れてください` };
  }
  const era = ERAS.find((e) => e.name === calendar)!;
  return {
    year: fromWareki(calendar, value),
    hint: `${calendar}は1〜${maxEraYear(era)}年で入れてください（元年は 1）`,
  };
}

// 書類やフォームに書き写せるよう、押すとその文字をコピーする
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          // コピーできない環境では何もしない
        }
      }}
      aria-label={`「${text}」をコピー`}
      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
    >
      {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
    </button>
  );
}

// 学歴の年（履歴書用）。たたんでおき、開いたときだけ出す
function SchoolSection({ birthYear }: { birthYear: number }) {
  const [setting, setSetting] = useStoredState(SCHOOL_STORAGE_KEY, { open: false, early: false });
  const events = schoolEvents(birthYear, setting.early);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <button
        type="button"
        onClick={() => setSetting((s) => ({ ...s, open: !s.open }))}
        aria-expanded={setting.open}
        className="flex items-center justify-between text-sm font-bold text-foreground"
      >
        {birthYear}年生まれの学歴の年（履歴書用）
        <ChevronDown size={18} className={cn("transition-transform", setting.open && "rotate-180")} />
      </button>
      {setting.open && (
        <>
          <label className="flex items-center gap-2 text-sm font-bold text-foreground">
            <input
              type="checkbox"
              checked={setting.early}
              onChange={(e) => setSetting((s) => ({ ...s, early: e.target.checked }))}
              className="size-4 accent-primary"
            />
            早生まれ（1月1日〜4月1日生まれ）
          </label>
          <table className="w-full text-sm tabular-nums">
            <tbody>
              {events.map((event) => {
                const wareki = toWarekiOn(event.year, event.month, event.month === 4 ? 1 : 31);
                return (
                  <tr key={event.label} className="border-t border-border">
                    <th className="py-1.5 pr-2 text-left font-bold text-muted-foreground">{event.label}</th>
                    <td className="py-1.5 pr-2">
                      {event.year}年{event.month}月
                    </td>
                    <td className="py-1.5 font-bold">{wareki ? `${wareki.label}${event.month}月` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-muted-foreground">
            ストレートに進学した場合の年です。浪人・留年などで1年ずれる場合は、前後の年を見てください。
          </p>
        </>
      )}
    </section>
  );
}

export function WarekiTool() {
  const currentYear = new Date().getFullYear();
  const [calendar, setCalendar] = useState(SEIREKI);
  const [value, setValue] = useState(currentYear);
  const { year, hint } = resolveYear(calendar, value);
  const wareki = year !== null ? toWarekiParts(year) : [];
  const age = year !== null ? ages(year, currentYear) : null;

  // 早見表で選んだ年の行が見えるように、表の枠の中だけをスクロールする
  // （scrollIntoView はページ全体も動かしてしまうため、枠のスクロール位置を直接変える）
  const tableRef = useRef<HTMLDivElement>(null);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    const box = tableRef.current;
    const row = selectedRowRef.current;
    if (!box || !row) return;
    const header = box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const top = row.offsetTop - header;
    const bottom = row.offsetTop + row.offsetHeight - box.clientHeight;
    if (box.scrollTop > top) box.scrollTop = top;
    else if (box.scrollTop < bottom) box.scrollTop = bottom;
  }, [year]);

  const rows = Array.from({ length: currentYear - TABLE_FROM + 1 }, (_, i) => currentYear - i);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        <div role="radiogroup" aria-label="西暦か元号か" className="flex flex-wrap gap-1.5">
          {CALENDARS.map((name) => (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={calendar === name}
              onClick={() => {
                // 今の年を、選んだ暦での数に置き換える（その元号に含まれないなら、元年にする）
                if (year !== null && name !== SEIREKI) {
                  const era = ERAS.find((e) => e.name === name)!;
                  const n = year - era.start + 1;
                  setValue(n >= 1 && n <= maxEraYear(era) ? n : 1);
                } else if (year !== null) {
                  setValue(year);
                }
                setCalendar(name);
              }}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
                calendar === name
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <label className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-muted-foreground">{calendar}</span>
          <input
            type="text"
            inputMode="numeric"
            aria-label={`${calendar}の年`}
            value={value > 0 ? String(value) : ""}
            placeholder="年"
            onChange={(e) => setValue(Number(e.target.value.replace(/\D/g, "").slice(0, 4)))}
            className="w-28 rounded-xl border border-border bg-background px-3 py-2 text-right text-3xl font-extrabold text-foreground tabular-nums"
          />
          <span className="text-lg font-bold text-muted-foreground">年</span>
        </label>
      </section>

      <section aria-live="polite" className="rounded-2xl bg-primary/5 p-5">
        {year === null ? (
          <p className="py-6 text-center text-sm font-bold text-muted-foreground">{hint}</p>
        ) : (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            <div className="col-span-2 flex flex-col items-center gap-1">
              <dt className="sr-only">西暦と和暦</dt>
              <dd className="flex items-center gap-1">
                <span className="text-4xl font-extrabold tabular-nums">西暦{year}年</span>
                <CopyButton text={`${year}年`} />
              </dd>
              {wareki.map((p) => (
                <dd key={p.label} className="flex items-center gap-1">
                  <span className="text-2xl font-extrabold text-primary">{p.label}</span>
                  <span className="text-sm font-bold text-muted-foreground">（{p.short}）</span>
                  <CopyButton text={p.label} />
                </dd>
              ))}
              {wareki.length > 1 && <dd className="text-xs text-muted-foreground">この年の途中で元号が変わりました</dd>}
            </div>
            <div className="flex flex-col items-center gap-0.5 rounded-xl bg-card px-2 py-3">
              <dt className="text-xs font-bold text-muted-foreground">この年に生まれた人</dt>
              <dd className="text-center text-base font-extrabold tabular-nums">
                {age === null ? "まだ生まれていません" : `今年${age.after}歳になる`}
              </dd>
              {age !== null && age.after > 0 && (
                <dd className="text-xs text-muted-foreground tabular-nums">誕生日前は{age.before}歳</dd>
              )}
            </div>
            <div className="flex flex-col items-center gap-0.5 rounded-xl bg-card px-2 py-3">
              <dt className="text-xs font-bold text-muted-foreground">干支</dt>
              <dd className="text-base font-extrabold">{eto(year)}</dd>
            </div>
          </dl>
        )}
      </section>

      {year !== null && age !== null && <SchoolSection birthYear={year} />}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-foreground">早見表（行を押すとその年を表示）</h2>
        <div
          ref={tableRef}
          role="region"
          aria-label="早見表"
          tabIndex={0}
          className="relative max-h-[360px] overflow-y-auto rounded-2xl border border-border bg-card"
        >
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-bold">西暦</th>
                <th className="px-3 py-2 text-left font-bold">和暦</th>
                <th className="px-3 py-2 text-right font-bold">年齢</th>
                <th className="px-3 py-2 text-left font-bold">干支</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((y) => {
                const selected = y === year;
                return (
                  <tr
                    key={y}
                    ref={selected ? selectedRowRef : undefined}
                    onClick={() => {
                      setCalendar(SEIREKI);
                      setValue(y);
                    }}
                    className={cn(
                      "cursor-pointer border-t border-border hover:bg-muted",
                      selected && "bg-primary/10 font-bold",
                    )}
                  >
                    <td className="px-3 py-1.5">{y}</td>
                    <td className="px-3 py-1.5">{toWareki(y).join(" / ")}</td>
                    <td className="px-3 py-1.5 text-right">{currentYear - y}歳</td>
                    <td className="px-3 py-1.5">{eto(y).slice(0, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">年齢は、今年の誕生日を迎えたあとの年齢です。</p>
      </section>
    </div>
  );
}
