import { useCallback, useEffect, useState } from "react";
import { useAlarmSound } from "@/app/play/[slug]/_tools/useAlarmSound";
import { useStoredState } from "@/app/play/[slug]/_tools/useStoredState";
import { DEFAULT_TIMER_MS, STORAGE_KEYS, TICK_MS } from "@/app/play/[slug]/_tools/timerStopwatch/constants";
import {
  createStopwatch,
  createTimer,
  finishTimer,
  lapStopwatch,
  pauseStopwatch,
  pauseTimer,
  resetTimer,
  startStopwatch,
  startTimer,
  type StopwatchState,
  type TimerState,
} from "@/app/play/[slug]/_tools/timerStopwatch/logic";

// 動いている間だけ、今の時刻を一定間隔で更新する。
// 動き出した直後は止まっていた間の古い時刻のことがあるが、計算側（timerRemaining など）で範囲に収める
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function useTimer() {
  const [timer, setTimer] = useStoredState<TimerState>(STORAGE_KEYS.timer, createTimer(DEFAULT_TIMER_MS));
  const alarm = useAlarmSound();
  const now = useNow(timer.status === "running");

  // 終わる時刻になったら終了にする（音は useAlarmSound に予約してあるので、ここでは鳴らさない）。
  // 開き直したときにもう時刻を過ぎていたら、すぐ終了にする
  useEffect(() => {
    if (timer.status !== "running" || timer.endAt === null) return;
    const id = window.setTimeout(
      () => {
        setTimer((current) => (current.status === "running" ? finishTimer(current) : current));
        navigator.vibrate?.([200, 100, 200]);
      },
      Math.max(0, timer.endAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [timer.status, timer.endAt, setTimer]);

  const setDuration = useCallback(
    (durationMs: number) => {
      alarm.cancel();
      setTimer(createTimer(durationMs));
    },
    [alarm, setTimer],
  );

  const start = useCallback(() => {
    alarm.prime();
    const started = startTimer(timer.status === "finished" ? resetTimer(timer) : timer, Date.now());
    if (started.status === "running" && started.endAt !== null) {
      alarm.scheduleAt(started.endAt);
    }
    setTimer(started);
  }, [alarm, timer, setTimer]);

  const pause = useCallback(() => {
    alarm.cancel();
    setTimer((current) => pauseTimer(current, Date.now()));
  }, [alarm, setTimer]);

  // リセット（鳴っているアラームを止めるのも兼ねる）
  const reset = useCallback(() => {
    alarm.cancel();
    setTimer((current) => resetTimer(current));
  }, [alarm, setTimer]);

  return { timer, now, setDuration, start, pause, reset };
}

export function useStopwatch() {
  const [stopwatch, setStopwatch] = useStoredState<StopwatchState>(STORAGE_KEYS.stopwatch, createStopwatch());
  const now = useNow(stopwatch.status === "running");

  const start = useCallback(() => setStopwatch((current) => startStopwatch(current, Date.now())), [setStopwatch]);
  const pause = useCallback(() => setStopwatch((current) => pauseStopwatch(current, Date.now())), [setStopwatch]);
  const lap = useCallback(() => setStopwatch((current) => lapStopwatch(current, Date.now())), [setStopwatch]);
  const reset = useCallback(() => setStopwatch(createStopwatch()), [setStopwatch]);

  return { stopwatch, now, start, pause, lap, reset };
}
