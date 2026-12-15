// リズムゲームの時計。基準は AudioContext の時刻（秒）。画面の更新（requestAnimationFrame）は遅れることがあるので、
// 判定は「押した瞬間の時刻（event.timeStamp）」を AudioContext の時刻に直して行う

// performance.now() の時刻（ms）を、そのとき耳に届いていた音の AudioContext の時刻（秒）に直す。
// getOutputTimestamp はスピーカーから出ている音の時刻を返すので、出力の遅れ（Bluetooth など）もある程度ふくめられる
export function contextTimeAt(ctx: AudioContext, performanceMs: number): number {
  const stamp = typeof ctx.getOutputTimestamp === "function" ? ctx.getOutputTimestamp() : null;
  if (stamp && stamp.contextTime !== undefined && stamp.performanceTime !== undefined && stamp.performanceTime > 0) {
    return stamp.contextTime + (performanceMs - stamp.performanceTime) / 1000;
  }
  return ctx.currentTime - (performance.now() - performanceMs) / 1000;
}

// 画面に出すための「今、耳に届いている音の時刻」
export function heardTime(ctx: AudioContext): number {
  return contextTimeAt(ctx, performance.now());
}

// 1拍・1小節の長さ（秒）
export const beatSeconds = (bpm: number) => 60 / bpm;
export const barSeconds = (bpm: number) => (60 / bpm) * 4;

// 判定の幅（秒）。ずれがこれ以内なら PERFECT / GREAT、それより外は MISS
export const PERFECT_WINDOW = 0.05;
export const GREAT_WINDOW = 0.11;

export type Judgement = "perfect" | "great";

export function judge(diff: number): Judgement | null {
  const abs = Math.abs(diff);
  if (abs <= PERFECT_WINDOW) return "perfect";
  if (abs <= GREAT_WINDOW) return "great";
  return null;
}
