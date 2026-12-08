"use client";

import { useEffect, useRef } from "react";
import { BellRing, Hourglass, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { STORAGE_KEYS } from "@/app/play/[slug]/_tools/timerStopwatch/constants";
import {
  formatStopwatch,
  formatTimer,
  stopwatchElapsed,
  timerRemaining,
} from "@/app/play/[slug]/_tools/timerStopwatch/logic";
import { StopwatchPanel } from "@/app/play/[slug]/_tools/timerStopwatch/StopwatchPanel";
import { TimerPanel } from "@/app/play/[slug]/_tools/timerStopwatch/TimerPanel";
import { useStopwatch, useTimer } from "@/app/play/[slug]/_tools/timerStopwatch/useTimerStopwatch";

type Tab = "timer" | "stopwatch";

export function TimerStopwatchTool() {
  const [tab, setTab] = useStoredState<Tab>(STORAGE_KEYS.tab, "timer");
  // タブを切り替えても、裏のタイマーが終わったことに気づけるよう、両方の状態をここで持つ
  const timer = useTimer();
  const stopwatch = useStopwatch();
  const timerStatus = timer.timer.status;
  const finished = timerStatus === "finished";

  // ブラウザのタブ名に、タイマーの残り時間を出す（別のタブを見ていても分かるように）
  const originalTitleRef = useRef<string | null>(null);
  useEffect(() => {
    originalTitleRef.current = document.title;
    return () => {
      if (originalTitleRef.current !== null) document.title = originalTitleRef.current;
    };
  }, []);
  const timerText = formatTimer(timerRemaining(timer.timer, timer.now));
  useEffect(() => {
    const original = originalTitleRef.current;
    if (original === null) return;
    if (timerStatus === "finished") document.title = `⏰ 時間です！ | ${original}`;
    else if (timerStatus === "running") document.title = `${timerText} | ${original}`;
    else document.title = original;
  }, [timerStatus, timerText]);

  // キーボード: スペースでスタート / 一時停止（鳴っていたら止める）、R でリセット、L でラップ
  const actionsRef = useRef({ tab, timer, stopwatch });
  useEffect(() => {
    actionsRef.current = { tab, timer, stopwatch };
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
      const { tab: current, timer: t, stopwatch: s } = actionsRef.current;
      const key = event.key.toLowerCase();
      if (key === " ") {
        event.preventDefault();
        if (t.timer.status === "finished") t.reset();
        else if (current === "timer") (t.timer.status === "running" ? t.pause : t.start)();
        else (s.stopwatch.status === "running" ? s.pause : s.start)();
      } else if (key === "r") {
        if (current === "timer") t.reset();
        else if (s.stopwatch.status !== "running") s.reset();
      } else if (key === "l" && current === "stopwatch") {
        s.lap();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const tabs: { value: Tab; label: string; Icon: typeof Timer; badge: string | null }[] = [
    {
      value: "timer",
      label: "タイマー",
      Icon: Hourglass,
      badge: timerStatus === "running" || timerStatus === "paused" ? timerText : null,
    },
    {
      value: "stopwatch",
      label: "ストップウォッチ",
      Icon: Timer,
      badge:
        stopwatch.stopwatch.status !== "idle"
          ? formatStopwatch(stopwatchElapsed(stopwatch.stopwatch, stopwatch.now)).replace(/\.\d+$/, "")
          : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="ツールの切り替え" className="flex rounded-full bg-slate-200 p-1">
        {tabs.map(({ value, label, Icon, badge }) => (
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
            {badge && tab !== value && <span className="text-xs text-primary tabular-nums">{badge}</span>}
          </button>
        ))}
      </div>

      {/* ストップウォッチを見ている間にタイマーが終わったとき */}
      {finished && tab !== "timer" && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl bg-rose-500 px-4 py-3 text-white"
        >
          <span className="flex items-center gap-2 font-bold">
            <BellRing size={18} className="animate-pulse motion-reduce:animate-none" />
            タイマーの時間です！
          </span>
          <Button size="sm" variant="secondary" onClick={timer.reset} className="font-bold">
            止める
          </Button>
        </div>
      )}

      <div role="tabpanel">
        {tab === "timer" ? (
          <TimerPanel
            timer={timer.timer}
            now={timer.now}
            onSetDuration={timer.setDuration}
            onStart={timer.start}
            onPause={timer.pause}
            onReset={timer.reset}
          />
        ) : (
          <StopwatchPanel
            stopwatch={stopwatch.stopwatch}
            now={stopwatch.now}
            onStart={stopwatch.start}
            onPause={stopwatch.pause}
            onLap={stopwatch.lap}
            onReset={stopwatch.reset}
          />
        )}
      </div>

      <p className="hidden text-center text-xs text-muted-foreground pointer-fine:block">
        スペースでスタート / 一時停止 ・ R でリセット ・ L でラップ（ストップウォッチ）
      </p>
    </div>
  );
}
