import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";

// タイミング合わせの結果（ms）。押したタイミングが音より遅れる端末ではプラス。
// リズムゲーム共通で、このブラウザに覚えておく（判定では、押した時刻からこの分を引く）
export const OFFSET_LIMIT_MS = 250;

export function useRhythmOffset() {
  return useStoredState<number>("playhub:rhythm-offset", 0);
}

export function formatOffset(ms: number): string {
  if (ms === 0) return "±0ms";
  return `${ms > 0 ? "+" : "−"}${Math.abs(ms)}ms`;
}
