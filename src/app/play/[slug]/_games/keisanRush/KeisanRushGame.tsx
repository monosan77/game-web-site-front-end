"use client";

import { useEffect, type PointerEvent } from "react";
import { Delete, Play, Timer, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HURRY_SECONDS, TIME_LIMIT } from "@/app/play/[slug]/_games/keisanRush/constants";
import { useKeisanRush } from "@/app/play/[slug]/_games/keisanRush/useKeisanRush";

// レベルが上がって新しく出る問題（kindsFor の順）
const NEW_KINDS = ["", "足し算", "引き算", "かけ算", "わり算", "2けたの足し算", "2けたの引き算", "3つの数の計算"];

// キーパッドの並び（電話と同じ、上が 1・2・3）
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function KeisanRushGame(props: GameProps) {
  const { phase, view, level, multiplier, timeLeft, countLeft, feedback, levelUp, result, start, pressDigit, erase } =
    useKeisanRush(props);

  // キーボード（数字・Backspace）でも打てる
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        if (!event.repeat) pressDigit(event.key);
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        erase();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pressDigit, erase]);

  const seconds = Math.ceil(timeLeft / 1000);
  const hurry = phase === "playing" && seconds <= HURRY_SECONDS;
  const wrong = feedback?.type === "wrong" && view.locked;
  const correct = feedback?.type === "correct" && view.locked;
  const active = phase === "playing";

  // 押した瞬間に打つ（クリックより速く反応する）
  const onDigit = (digit: string) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    pressDigit(digit);
  };
  const onErase = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    erase();
  };

  const keyClass =
    "flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-white text-2xl font-black text-slate-800 shadow-[inset_0_-4px_0_rgba(15,23,42,0.12)] ring-1 ring-slate-200 transition-transform select-none active:translate-y-0.5 active:bg-sky-50 active:shadow-[inset_0_-1px_0_rgba(15,23,42,0.12)] disabled:opacity-50 sm:h-16 [-webkit-touch-callout:none]";

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-12rem))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-18rem))]">
      {/* 残り時間・レベル・倍率 */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <Timer size={18} className={hurry ? "text-rose-500" : "text-sky-600"} />
        <span
          className={cn("w-7 shrink-0 text-lg font-black tabular-nums", hurry ? "text-rose-500" : "text-foreground")}
        >
          {seconds}
        </span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" role="img" aria-label="残り時間">
          <span
            className={cn("block h-full rounded-full", hurry ? "bg-rose-500" : "bg-sky-500")}
            style={{ width: `${(timeLeft / (TIME_LIMIT * 1000)) * 100}%` }}
          />
        </span>
        <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-700 tabular-nums">
          Lv.{level}
        </span>
        <span
          className={cn(
            "flex shrink-0 items-center gap-0.5 text-sm font-extrabold tabular-nums",
            multiplier > 1 ? "text-amber-600" : "text-muted-foreground",
          )}
        >
          <Zap size={14} className={multiplier > 1 ? "fill-amber-400" : ""} />×{multiplier.toFixed(1)}
        </span>
      </div>

      {/* 問題 */}
      <div
        // 画面の確認（Playwright）で、今の問題を読み取るための目印
        data-phase={phase}
        data-problem={phase === "playing" && !view.locked ? view.problem.text : ""}
        className="relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(120%_100%_at_50%_0%,#e0f2fe_0%,#bae6fd_60%,#7dd3fc_100%)] p-3 shadow-[0_10px_30px_-14px_rgba(3,105,161,0.6)] ring-1 ring-sky-300"
      >
        <div
          key={wrong ? `w${feedback?.id}` : "card"}
          className={cn(
            "relative flex h-[clamp(130px,24dvh,190px)] flex-col items-center justify-center gap-2 rounded-2xl bg-white/85 ring-1 ring-sky-200 transition-colors",
            wrong && "animate-shake bg-rose-50 ring-rose-300 motion-reduce:animate-none",
            correct && "bg-emerald-50 ring-emerald-300",
          )}
        >
          {phase === "playing" || phase === "over" ? (
            <>
              <span className="text-[clamp(2rem,9vw,3rem)] leading-none font-black tracking-wide text-slate-800 tabular-nums">
                {view.problem.text} =
              </span>
              <span
                className={cn(
                  "flex h-14 min-w-28 items-center justify-center rounded-xl border-2 px-4 text-[clamp(1.75rem,8vw,2.5rem)] font-black tabular-nums",
                  wrong
                    ? "border-rose-300 text-rose-500 line-through"
                    : correct
                      ? "border-emerald-400 text-emerald-600"
                      : "border-sky-300 text-slate-800",
                )}
              >
                {view.input || <span className="text-slate-300">?</span>}
              </span>
              {wrong && feedback && (
                <span className="absolute bottom-2 text-sm font-extrabold text-rose-600">正解は {feedback.answer}</span>
              )}
              {correct && feedback && (
                <span
                  key={feedback.id}
                  className="pointer-events-none absolute top-3 right-4 animate-score-gain text-xl font-black text-emerald-600 motion-reduce:animate-none"
                >
                  +{feedback.points}
                </span>
              )}
            </>
          ) : phase === "countdown" ? (
            <span
              key={Math.ceil(countLeft / 1000)}
              className="animate-result-pop text-6xl font-black text-sky-600 motion-reduce:animate-none"
            >
              {Math.max(1, Math.ceil(countLeft / 1000))}
            </span>
          ) : (
            <span className="text-4xl font-black text-slate-300">? + ? =</span>
          )}
        </div>

        {/* レベルアップ */}
        {levelUp && phase === "playing" && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <span
              key={levelUp.id}
              className="animate-stage-banner rounded-full bg-sky-600 px-3 py-1 text-sm font-black whitespace-nowrap text-white shadow motion-reduce:animate-none"
            >
              レベル {levelUp.level}！{NEW_KINDS[levelUp.level] ? ` ${NEW_KINDS[levelUp.level]}が出る` : " 点が上がる"}
            </span>
          </div>
        )}

        {/* 連続正解 */}
        {phase === "playing" && view.combo >= 3 && (
          <span className="pointer-events-none absolute bottom-4 left-5 text-xs font-extrabold text-amber-600">
            {view.combo} 問 連続正解
          </span>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-sky-950/40 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
              <span className="text-lg font-extrabold">計算ラッシュ</span>
              <span className="text-sm text-muted-foreground">
                {TIME_LIMIT}秒で、計算をどんどん解こう。続けて正解すると点が上がる
              </span>
              <Button type="button" size="lg" className="w-full" onClick={start}>
                <Play className="size-4 fill-current" />
                スタート
              </Button>
            </div>
          </div>
        )}

        {phase === "over" && result && (
          <div
            aria-live="polite"
            className="absolute inset-0 z-20 flex items-center justify-center bg-sky-950/40 p-4 backdrop-blur-[2px]"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center shadow-2xl motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">タイムアップ！</span>
              <span className="flex gap-3 text-sm font-bold tabular-nums">
                <span className="text-emerald-600">正解 {result.correct}</span>
                <span className="text-rose-500">まちがい {result.wrong}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                最大 {result.maxCombo} 問連続 ・ レベル {result.level}
              </span>
              <span className="text-xl font-extrabold tabular-nums">{view.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      {/* キーパッド */}
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={!active}
            onPointerDown={onDigit(digit)}
            className={keyClass}
            aria-label={digit}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          disabled={!active}
          onPointerDown={onDigit("0")}
          className={cn(keyClass, "col-span-2")}
          aria-label="0"
        >
          0
        </button>
        <button
          type="button"
          disabled={!active}
          onPointerDown={onErase}
          className={cn(keyClass, "bg-slate-100 text-slate-500")}
          aria-label="1文字消す"
        >
          <Delete className="size-6" />
        </button>
      </div>
    </div>
  );
}
