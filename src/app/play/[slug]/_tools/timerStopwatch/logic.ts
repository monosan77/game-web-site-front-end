// タイマーとストップウォッチの計算（React 非依存）。
// 時刻は Date.now() の ms。動いている間は「終わる時刻・始めた時刻」を持つので、タブを閉じて開き直しても続きから表示できる

export type TimerStatus = "idle" | "running" | "paused" | "finished";

export type TimerState = {
  // 設定した長さ
  durationMs: number;
  status: TimerStatus;
  // running のときの終わる時刻
  endAt: number | null;
  // paused のときの残り
  remainingMs: number;
};

export type StopwatchStatus = "idle" | "running" | "paused";

export type StopwatchState = {
  status: StopwatchStatus;
  // running のときの、計測を（再開して）始めた時刻
  startAt: number | null;
  // 止めるまでに計った時間の合計
  accumulatedMs: number;
  // ラップを押したときの合計時間（古い順）
  laps: number[];
};

export function createTimer(durationMs: number): TimerState {
  return { durationMs, status: "idle", endAt: null, remainingMs: durationMs };
}

export function timerRemaining(state: TimerState, now: number): number {
  switch (state.status) {
    case "running":
      // 古い時刻が渡されても、始めたときの残りより長くはしない
      return Math.min(state.remainingMs, Math.max(0, (state.endAt ?? now) - now));
    case "paused":
      return state.remainingMs;
    case "finished":
      return 0;
    default:
      return state.durationMs;
  }
}

export function startTimer(state: TimerState, now: number): TimerState {
  if (state.status === "running" || state.durationMs <= 0) return state;
  const remaining = state.status === "paused" ? state.remainingMs : state.durationMs;
  return { ...state, status: "running", endAt: now + remaining, remainingMs: remaining };
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== "running") return state;
  return { ...state, status: "paused", endAt: null, remainingMs: timerRemaining(state, now) };
}

export function finishTimer(state: TimerState): TimerState {
  return { ...state, status: "finished", endAt: null, remainingMs: 0 };
}

export function resetTimer(state: TimerState): TimerState {
  return createTimer(state.durationMs);
}

export function createStopwatch(): StopwatchState {
  return { status: "idle", startAt: null, accumulatedMs: 0, laps: [] };
}

export function stopwatchElapsed(state: StopwatchState, now: number): number {
  if (state.status === "running" && state.startAt !== null) {
    return state.accumulatedMs + Math.max(0, now - state.startAt);
  }
  return state.accumulatedMs;
}

export function startStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.status === "running") return state;
  return { ...state, status: "running", startAt: now };
}

export function pauseStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.status !== "running") return state;
  return { ...state, status: "paused", startAt: null, accumulatedMs: stopwatchElapsed(state, now) };
}

export function lapStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.status !== "running") return state;
  return { ...state, laps: [...state.laps, stopwatchElapsed(state, now)] };
}

export type LapRow = {
  number: number;
  lapMs: number;
  totalMs: number;
  // ラップが3つ以上のとき、一番速い・遅いラップに印を付ける
  fastest: boolean;
  slowest: boolean;
};

// 新しい順に並べたラップの一覧
export function lapRows(laps: number[]): LapRow[] {
  const lapTimes = laps.map((total, i) => total - (i === 0 ? 0 : laps[i - 1]));
  const marked = lapTimes.length >= 3;
  const fastest = Math.min(...lapTimes);
  const slowest = Math.max(...lapTimes);
  return lapTimes
    .map((lapMs, i) => ({
      number: i + 1,
      lapMs,
      totalMs: laps[i],
      fastest: marked && lapMs === fastest,
      slowest: marked && lapMs === slowest,
    }))
    .reverse();
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// タイマーの表示（秒は切り上げ。残り 0.3 秒なら 0:01、0 になったら 0:00）。1時間以上は h:mm:ss
export function formatTimer(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// ストップウォッチの表示（1/100 秒まで。切り捨て）。1時間以上は h:mm:ss.cc
export function formatStopwatch(ms: number): string {
  const centis = Math.floor(ms / 10);
  const h = Math.floor(centis / 360000);
  const m = Math.floor((centis % 360000) / 6000);
  const s = Math.floor((centis % 6000) / 100);
  const c = centis % 100;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}.${pad(c)}` : `${pad(m)}:${pad(s)}.${pad(c)}`;
}
