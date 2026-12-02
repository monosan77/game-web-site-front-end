"use client";

import { useEffect, useRef, useState } from "react";
import { History, PartyPopper, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { ItemListEditor } from "@/app/play/[slug]/_tools/ItemListEditor";
import {
  MAX_ITEMS,
  MAX_LABEL_LENGTH,
  MIN_ITEMS,
  PRESETS,
  RESULT_CARD_MS,
} from "@/app/play/[slug]/_tools/roulette/constants";
import { segmentColors } from "@/app/play/[slug]/_tools/roulette/logic";
import { RouletteWheel } from "@/app/play/[slug]/_tools/roulette/RouletteWheel";
import { useRoulette } from "@/app/play/[slug]/_tools/roulette/useRoulette";

export function RouletteTool() {
  const pointerRef = useRef<HTMLDivElement>(null);
  const roulette = useRoulette(pointerRef);
  const { settings, items, active, spinning, result, resultCount, pendingRemoval, canSpin, history } = roulette;

  // 盤面の上の結果カード。タップ・次に回す・一定時間たつ、のどれかで消す（消した回の番号を覚えておく）
  const [dismissedCount, setDismissedCount] = useState(0);
  useEffect(() => {
    if (resultCount === 0) return;
    const id = window.setTimeout(() => setDismissedCount(resultCount), RESULT_CARD_MS);
    return () => window.clearTimeout(id);
  }, [resultCount]);
  const showCard = result !== null && !spinning && dismissedCount !== resultCount;

  // キーボード: スペース / Enter で回す（入力欄・ボタンの上では、その要素の操作を優先する）
  const spinRef = useRef(roulette.spin);
  useEffect(() => {
    spinRef.current = roulette.spin;
  });
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLButtonElement ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat
      ) {
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        spinRef.current();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const tooFew = active.length < MIN_ITEMS;
  const filledCount = items.filter((item) => item.trim().length > 0).length;
  // 入力欄の横の印を、盤面の項目と同じ色にする
  const segmentColorList = segmentColors(active.length);
  const colors = new Map(active.map((item, i) => [item.index, segmentColorList[i]]));

  return (
    <div className="flex flex-col gap-6">
      {/* 盤面。針は上に固定し、盤面だけを回す */}
      <div className="relative mx-auto aspect-square w-full max-w-[400px]">
        {tooFew ? (
          <div className="flex size-full items-center justify-center rounded-full border-4 border-dashed border-slate-300 p-10 text-center text-sm font-bold text-muted-foreground">
            項目を{MIN_ITEMS}つ以上入れてください
          </div>
        ) : (
          <button
            type="button"
            onClick={roulette.spin}
            disabled={!canSpin}
            aria-label="ルーレットを回す"
            className="size-full rounded-full disabled:cursor-default"
          >
            <RouletteWheel items={active} wheelRef={roulette.wheelRef} highlight={result?.index ?? null} />
          </button>
        )}
        {showCard && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-[12%]">
            <button
              key={resultCount}
              type="button"
              onClick={() => setDismissedCount(resultCount)}
              aria-label="結果を閉じる"
              className="pointer-events-auto flex max-w-full animate-result-pop flex-col items-center gap-1 rounded-3xl border-4 border-white px-6 py-4 text-slate-900 shadow-2xl motion-reduce:animate-none"
              style={{ backgroundColor: colors.get(result.index) ?? "#ffffff" }}
            >
              <span className="flex items-center gap-1 text-sm font-extrabold tracking-widest">
                <PartyPopper size={16} />
                当たり！
              </span>
              <span className="line-clamp-2 text-3xl font-extrabold break-all sm:text-4xl">{result.label}</span>
            </button>
          </div>
        )}
        <div
          ref={pointerRef}
          aria-hidden
          className="pointer-events-none absolute top-[-6px] left-1/2 -ml-3 h-9 w-6 origin-top drop-shadow"
        >
          <svg viewBox="0 0 24 36" className="size-full">
            <path
              d="M 2 2 L 22 2 L 12 34 Z"
              className="fill-rose-500 stroke-white"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* 結果 */}
      <div className="flex min-h-[88px] flex-col items-center justify-center gap-2" aria-live="polite">
        {result ? (
          <>
            <p
              key={`${result.index}-${history.length}`}
              className="flex animate-tile-pop items-center gap-2 text-center text-3xl font-extrabold break-all text-foreground motion-reduce:animate-none"
            >
              <Sparkles className="size-7 shrink-0 text-amber-500" />
              {result.label}
            </p>
            {pendingRemoval && (
              <p className="text-xs font-bold text-muted-foreground">次に回すと「{pendingRemoval.label}」を外します</p>
            )}
          </>
        ) : (
          <p className="text-sm font-bold text-muted-foreground">{spinning ? "回転中…" : "盤面か下のボタンで回す"}</p>
        )}
      </div>

      <Button
        size="lg"
        onClick={roulette.spin}
        disabled={!canSpin}
        className="h-14 w-full max-w-[400px] self-center text-lg font-extrabold"
      >
        {spinning ? "回転中…" : "回す"}
      </Button>

      {/* 項目の編集 */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground">項目</h2>
          <span
            className={cn(
              "text-xs font-bold tabular-nums",
              filledCount < MIN_ITEMS ? "text-rose-600" : "text-muted-foreground",
            )}
          >
            {filledCount} / {MAX_ITEMS}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={spinning}
              onClick={() => roulette.replaceItems(preset.items)}
              className="rounded-full border border-border bg-background px-3 py-1 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <ItemListEditor
          items={items}
          maxItems={MAX_ITEMS}
          maxLength={MAX_LABEL_LENGTH}
          placeholder="項目を入力"
          colors={colors}
          excluded={settings.excluded}
          disabled={spinning}
          onUpdate={roulette.updateItem}
          onInsert={roulette.insertItems}
          onRemove={roulette.removeItem}
          onClear={() => roulette.replaceItems([""])}
        />
        <label className="flex items-center gap-2 text-sm font-bold text-foreground">
          <input
            type="checkbox"
            checked={settings.removeWinner}
            onChange={(e) => roulette.setRemoveWinner(e.target.checked)}
            className="size-4 accent-primary"
          />
          当たった項目を外す（くじ引き）
        </label>
        {settings.excluded.length > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-xs font-bold text-muted-foreground">
            <span>
              外した項目 {settings.excluded.length} 個（残り {active.length} 個）
            </span>
            <Button size="sm" variant="outline" onClick={roulette.restoreAll} disabled={spinning}>
              <RotateCcw />
              すべて戻す
            </Button>
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <History size={16} />
              履歴
            </h2>
            <Button size="sm" variant="ghost" onClick={roulette.clearHistory} aria-label="履歴を消す">
              <Trash2 />
            </Button>
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {history.map((label, i) => (
              <li
                key={i}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-bold",
                  i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                )}
              >
                {label}
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="hidden text-center text-xs text-muted-foreground pointer-fine:block">
        スペース / Enter でも回せます
      </p>
    </div>
  );
}
