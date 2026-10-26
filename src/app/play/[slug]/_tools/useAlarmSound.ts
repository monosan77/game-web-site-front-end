import { useCallback, useEffect, useRef } from "react";

// 「ピピピッ」1回分の音の開始位置（秒）と長さ（秒）
const BEEP_OFFSETS = [0, 0.15, 0.3];
const BEEP_LENGTH = 0.1;
// 1秒ごとに繰り返し、この回数で止める（止め忘れても鳴り続けないように）
const REPEAT_INTERVAL = 1;
const REPEAT_COUNT = 30;
const FREQUENCY = 880;
const VOLUME = 0.25;

// アラーム音（Web Audio で作る電子音。音声ファイルは使わない）。
// 鳴らす時刻をあらかじめ予約する。ブラウザは裏に回ったタブのタイマー処理を遅らせるが、音の予約は遅れないため。
// ブラウザは操作なしに音を鳴らせないので、スタートボタンなどの操作のときに prime() を呼んでおく
export function useAlarmSound() {
  const contextRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<OscillatorNode[]>([]);

  const prime = useCallback(() => {
    try {
      contextRef.current ??= new AudioContext();
      void contextRef.current.resume();
    } catch {
      // 音を鳴らせない環境では、画面の表示だけで知らせる
    }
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
      const ctx = contextRef.current;
      if (!ctx) return;
      const start = ctx.currentTime + Math.max(0, (at - Date.now()) / 1000);
      for (let i = 0; i < REPEAT_COUNT; i++) {
        for (const offset of BEEP_OFFSETS) {
          const time = start + i * REPEAT_INTERVAL + offset;
          const oscillator = ctx.createOscillator();
          const gain = ctx.createGain();
          oscillator.type = "square";
          oscillator.frequency.value = FREQUENCY;
          gain.gain.setValueAtTime(VOLUME, time);
          gain.gain.exponentialRampToValueAtTime(0.001, time + BEEP_LENGTH);
          oscillator.connect(gain).connect(ctx.destination);
          oscillator.start(time);
          oscillator.stop(time + BEEP_LENGTH);
          nodesRef.current.push(oscillator);
        }
      }
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { prime, scheduleAt, cancel };
}
