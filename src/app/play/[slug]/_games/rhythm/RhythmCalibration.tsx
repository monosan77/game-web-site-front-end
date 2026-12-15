"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Hand, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import { beatSeconds, contextTimeAt, heardTime } from "@/app/play/[slug]/_games/rhythm/clock";
import { createSynth, type Synth } from "@/app/play/[slug]/_games/rhythm/synth";
import { formatOffset, OFFSET_LIMIT_MS } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

// タイミング合わせ: メトロノームを鳴らし、音に合わせてたたいてもらって、押す時刻のずれの真ん中の値を測る
const BPM = 100;
const COUNT_IN = 4;
const TAPS = 8;
const MIN_TAPS = 5;

type Phase = "idle" | "running" | "done";

function median(values: number[]): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function RhythmCalibration({
  offsetMs,
  onChange,
  onClose,
}: {
  offsetMs: number;
  onChange: (ms: number) => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [beat, setBeat] = useState(-1);
  const [tapCount, setTapCount] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const runRef = useRef<{ synth: Synth; start: number; taps: number[] } | null>(null);

  // 今が何拍目か（画面の点滅）と、終わったかを見る
  useEffect(() => {
    if (phase !== "running") return;
    let frame = 0;
    const loop = () => {
      const run = runRef.current;
      if (!run) return;
      const now = heardTime(run.synth.ctx);
      const current = Math.floor((now - run.start) / beatSeconds(BPM));
      setBeat(current);
      if (current >= COUNT_IN + TAPS + 1) {
        const beats = Array.from({ length: TAPS }, (_, i) => run.start + beatSeconds(BPM) * (COUNT_IN + i));
        const diffs = run.taps
          .map((tap) => {
            const nearest = beats.reduce((a, b) => (Math.abs(b - tap) < Math.abs(a - tap) ? b : a));
            return tap - nearest;
          })
          .filter((diff) => Math.abs(diff) <= beatSeconds(BPM) * 0.4);
        setResult(
          diffs.length >= MIN_TAPS
            ? Math.max(-OFFSET_LIMIT_MS, Math.min(OFFSET_LIMIT_MS, Math.round(median(diffs) * 1000)))
            : null,
        );
        setPhase("done");
        run.synth.dispose();
        runRef.current = null;
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  useEffect(() => () => runRef.current?.synth.dispose(), []);

  const start = () => {
    const ctx = primeAudio() ?? getAudioContext();
    if (!ctx) return;
    runRef.current?.synth.dispose();
    const synth = createSynth(ctx);
    const begin = ctx.currentTime + 0.4;
    for (let i = 0; i < COUNT_IN + TAPS; i++) {
      synth.click(begin + beatSeconds(BPM) * i, i < COUNT_IN ? false : true);
    }
    runRef.current = { synth, start: begin, taps: [] };
    setTapCount(0);
    setBeat(-1);
    setResult(null);
    setPhase("running");
  };

  const tap = (event: PointerEvent<HTMLButtonElement>) => {
    const run = runRef.current;
    if (!run) return;
    run.taps.push(contextTimeAt(run.synth.ctx, event.timeStamp));
    run.synth.don(run.synth.ctx.currentTime, 0.35);
    setTapCount(run.taps.length);
  };

  const counting = phase === "running" && beat < COUNT_IN;

  return (
    <div className="flex w-full flex-col items-center gap-3 text-center">
      <p className="text-base font-extrabold">タイミング合わせ</p>
      <p className="text-sm text-muted-foreground">
        {phase === "running"
          ? counting
            ? `${COUNT_IN - Math.max(0, beat)} … 高い音から、音に合わせてたたいてね`
            : `音に合わせてたたいて（${tapCount} / ${TAPS}）`
          : phase === "done"
            ? result === null
              ? "うまく測れませんでした。もう一度ためしてください"
              : `ずれは ${formatOffset(result)} でした`
            : `「はじめる」を押すと、カチッという音が ${COUNT_IN + TAPS} 回鳴ります。高い音に変わったら、音に合わせて下のボタンをたたいてください`}
      </p>
      <button
        type="button"
        disabled={phase !== "running"}
        onPointerDown={tap}
        className={cn(
          "flex size-28 touch-manipulation items-center justify-center rounded-full bg-rose-500 text-white shadow-lg transition-transform select-none active:scale-95 disabled:bg-slate-300",
          phase === "running" && beat >= COUNT_IN && "ring-4 ring-rose-200",
        )}
        aria-label="音に合わせてたたく"
      >
        <Hand size={40} />
      </button>
      <div className="flex flex-wrap justify-center gap-2">
        {phase !== "running" && (
          <Button type="button" variant="outline" onClick={start}>
            <RotateCcw className="size-4" />
            {phase === "idle" ? "はじめる" : "もう一度"}
          </Button>
        )}
        {phase === "done" && result !== null && (
          <Button
            type="button"
            onClick={() => {
              onChange(result);
              onClose();
            }}
          >
            これにする
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onClose}>
          {phase === "done" && result !== null ? "やめる" : "もどる"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">今の設定: {formatOffset(offsetMs)}</p>
    </div>
  );
}
