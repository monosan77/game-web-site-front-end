import { useCallback, useEffect, useRef } from "react";
import { getAudioContext, playTone, primeAudio } from "@/app/play/[slug]/_sound/audio";

// 「ピピピッ」1回分の音の開始位置（秒）と長さ（秒）
const BEEP_OFFSETS = [0, 0.15, 0.3];
const BEEP_LENGTH = 0.1;
// 1秒ごとに繰り返し、この回数で止める（止め忘れても鳴り続けないように）
const REPEAT_INTERVAL = 1;
const REPEAT_COUNT = 30;
const FREQUENCY = 880;
const VOLUME = 0.25;

// アラーム音（Web Audio で作る電子音。音声ファイルは使わない）。アラームが役目なので、効果音のオン・オフ設定に関係なく鳴らす。
// 鳴らす時刻をあらかじめ予約する。ブラウザは裏に回ったタブのタイマー処理を遅らせるが、音の予約は遅れないため。
// ブラウザは操作なしに音を鳴らせないので、スタートボタンなどの操作のときに prime() を呼んでおく
export function useAlarmSound() {
  const nodesRef = useRef<OscillatorNode[]>([]);

  const prime = useCallback(() => {
    // マナーモード中でも鳴らす（ほかのアプリの音楽は止まる）
    primeAudio("alarm");
  }, []);

  const cancel = useCallback(() => {
    for (const node of nodesRef.current) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // すでに止まっている
      }
    }
    nodesRef.current = [];
  }, []);

  // 時刻 at（Date.now() と同じ基準の ms）から鳴らし始めるよう予約する
  const scheduleAt = useCallback(
    (at: number) => {
      cancel();
      const ctx = getAudioContext();
      if (!ctx) return;
      const start = ctx.currentTime + Math.max(0, (at - Date.now()) / 1000);
      for (let i = 0; i < REPEAT_COUNT; i++) {
        for (const offset of BEEP_OFFSETS) {
          nodesRef.current.push(
            playTone(ctx, {
              frequency: FREQUENCY,
              at: start + i * REPEAT_INTERVAL + offset,
              duration: BEEP_LENGTH,
              volume: VOLUME,
            }),
          );
        }
      }
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { prime, scheduleAt, cancel };
}
