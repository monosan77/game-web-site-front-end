// チーム分けの効果音（Web Audio で作る電子音）。効果音のオン・オフ設定に従う
import { getAudioContext, playTone } from "@/app/play/[slug]/_sound/audio";
import { isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

// 1人配るごとの「ポン」。配るほど少しずつ高くする
export function playDeal(index: number) {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return;
  playTone(ctx, {
    frequency: Math.min(1200, 520 + index * 18),
    at: ctx.currentTime,
    duration: 0.08,
    volume: 0.12,
    type: "sine",
  });
}

// くじを開いたときの「ジャン！」（ド・ミ・ソを素早く上がって、和音で止める。チームごとに少し高さを変える）
export function playReveal(team: number) {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return;
  const now = ctx.currentTime;
  const base = 523.25 * Math.pow(2, (team % 5) / 12);
  [1, 1.26, 1.5].forEach((ratio, i) => {
    playTone(ctx, { frequency: base * ratio, at: now + i * 0.05, duration: 0.12, volume: 0.1, type: "triangle" });
  });
  [1, 1.26, 1.5, 2].forEach((ratio) => {
    playTone(ctx, { frequency: base * ratio, at: now + 0.16, duration: 0.5, volume: 0.06, type: "triangle" });
  });
}

// 配り終わったときの「キンコーン」
export function playDone() {
  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) return;
  const now = ctx.currentTime;
  playTone(ctx, { frequency: 1318.5, at: now, duration: 0.5, volume: 0.15, type: "sine" });
  playTone(ctx, { frequency: 1046.5, at: now + 0.18, duration: 0.8, volume: 0.15, type: "sine" });
}
