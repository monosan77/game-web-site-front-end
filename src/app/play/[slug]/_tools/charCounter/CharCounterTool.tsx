"use client";

import { useState } from "react";
import { ClipboardPaste, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { countChars, formatManuscript, limitStatus, type LimitMode } from "@/app/play/[slug]/_tools/charCounter/logic";

const LIMIT_STORAGE_KEY = "playhub:char-counter:limit";
// 指定文字数の上限
const MAX_LIMIT = 1_000_000;

type LimitSetting = { limit: number; mode: LimitMode };

const MODES: { value: LimitMode; label: string }[] = [
  { value: "max", label: "以内" },
  { value: "min", label: "以上" },
];

function format(n: number): string {
  return n.toLocaleString("ja-JP");
}

// 文字数カウンター。入れた文章は保存しない（共用のパソコンに残らないように）。指定文字数だけ覚えておく
export function CharCounterTool() {
  const [text, setText] = useState("");
  const [setting, setSetting] = useStoredState<LimitSetting>(LIMIT_STORAGE_KEY, { limit: 0, mode: "max" });
  const stats = countChars(text);
  const status = setting.limit > 0 ? limitStatus(stats.total, setting.limit, setting.mode) : null;

  async function paste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      // 読み取りを許可されなかったときは、入力欄に直接貼り付けてもらう
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="outline" onClick={paste}>
            <ClipboardPaste />
            貼り付け
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setText("")} disabled={text === ""}>
            <Trash2 />
            クリア
          </Button>
        </div>
        {/* 最初の高さは 220px。右下のつまみで大きくできるのは、入力欄と結果がいっしょに画面に収まる（ページがスクロールしない）ところまで。
            「画面の高さ − ヘッダー・余白・ボタン・結果の欄など（約 30rem）」を上限にし、長い文章は入力欄の中でスクロールする */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="ここに文章を貼り付けるか、入力してください"
          aria-label="数える文章"
          className="h-[220px] max-h-[max(220px,calc(100dvh-30rem))] min-h-[140px] w-full resize-y rounded-2xl border border-border bg-card px-4 py-3 text-base leading-relaxed text-foreground focus:border-primary focus:outline-none"
        />
        <p className="text-xs text-muted-foreground">入れた文章は保存されません。</p>
      </section>

      <section aria-live="polite" className="flex flex-col gap-4 rounded-2xl bg-primary/5 p-5">
        <div className="flex items-baseline justify-center gap-2">
          <span
            className={cn(
              "text-5xl font-extrabold tabular-nums",
              status && !status.ok && setting.mode === "max" && "text-rose-600",
            )}
          >
            {format(stats.total)}
          </span>
          <span className="text-base font-bold text-muted-foreground">
            文字{setting.limit > 0 && ` / ${format(setting.limit)}`}
          </span>
        </div>

        {/* 指定文字数（◯字以内 / ◯字以上）。入れたときだけ、残りとバーを出す */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <input
                type="text"
                inputMode="numeric"
                placeholder="指定なし"
                aria-label="指定文字数"
                value={setting.limit > 0 ? String(setting.limit) : ""}
                onChange={(e) => {
                  const limit = Math.min(MAX_LIMIT, Number(e.target.value.replace(/\D/g, "")));
                  setSetting((current) => ({ ...current, limit }));
                }}
                className="w-24 rounded-lg border border-border bg-card px-2 py-1 text-right text-base text-foreground tabular-nums"
              />
              文字
              <div role="radiogroup" aria-label="以内か以上か" className="flex rounded-full bg-slate-200 p-0.5">
                {MODES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={setting.mode === value}
                    onClick={() => setSetting((current) => ({ ...current, mode: value }))}
                    className={cn(
                      "rounded-full px-3 py-0.5 text-sm font-bold transition-colors",
                      setting.mode === value ? "bg-card text-foreground shadow" : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {status && (
              <span
                className={cn(
                  "tabular-nums",
                  status.ok
                    ? setting.mode === "min"
                      ? "text-emerald-600"
                      : "text-foreground"
                    : setting.mode === "max"
                      ? "text-rose-600"
                      : "text-foreground",
                )}
              >
                {status.message}
              </span>
            )}
          </div>
          {status && (
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-150",
                  setting.mode === "max"
                    ? status.ok
                      ? "bg-primary"
                      : "bg-rose-500"
                    : status.ok
                      ? "bg-emerald-500"
                      : "bg-primary",
                )}
                style={{ width: `${Math.min(100, status.ratio * 100)}%` }}
              />
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-2 text-center">
          {[
            { label: "空白・改行を除く", value: `${format(stats.withoutSpaces)}文字` },
            { label: "原稿用紙（20字×20行）", value: formatManuscript(stats) },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-0.5 rounded-xl bg-card px-2 py-2.5">
              <dt className="text-[11px] font-bold text-muted-foreground">{label}</dt>
              <dd className="text-base font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
