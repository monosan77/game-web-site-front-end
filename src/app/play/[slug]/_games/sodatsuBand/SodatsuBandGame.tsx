"use client";

import { useEffect, type PointerEvent } from "react";
import {
  Disc3,
  Drum,
  Guitar,
  Music,
  Piano,
  Play,
  SlidersHorizontal,
  Sparkles,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { LANES, MAX_STAGE, STAGES } from "@/app/play/[slug]/_games/sodatsuBand/constants";
import type { Lane } from "@/app/play/[slug]/_games/sodatsuBand/logic";
import { useSodatsuBand, type FallingNote, type Hit } from "@/app/play/[slug]/_games/sodatsuBand/useSodatsuBand";
import { RhythmCalibration } from "@/app/play/[slug]/_games/rhythm/RhythmCalibration";
import { formatOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

const HIT_COLORS: Record<Hit, string> = { perfect: "#facc15", great: "#4ade80", miss: "#f87171" };
const HIT_LABELS: Record<Hit, string> = { perfect: "PERFECT", great: "GREAT", miss: "MISS" };

// バンドのメンバー（段階の順）
const MEMBERS: { icon: LucideIcon; color: string }[] = [
  { icon: Drum, color: "#f43f5e" },
  { icon: Disc3, color: "#f59e0b" },
  { icon: Guitar, color: "#10b981" },
  { icon: Piano, color: "#0ea5e9" },
  { icon: Music, color: "#8b5cf6" },
  { icon: Sparkles, color: "#ec4899" },
];

// 判定の線の高さ（レーンの上から何%）
const HIT_LINE = 86;

function Note({ note }: { note: FallingNote }) {
  const color = LANES[note.lane].color;
  const top = `${note.y * HIT_LINE}%`;
  if (note.state === "ahead") {
    return (
      <span
        className="absolute left-1/2 h-3.5 w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white/80"
        style={{ top, background: color, boxShadow: `0 0 10px ${color}` }}
      />
    );
  }
  const fade = 1 - note.age;
  if (note.state === "miss") {
    return (
      <span
        className="absolute left-1/2 h-3 w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400/60"
        style={{ top, opacity: fade }}
      />
    );
  }
  // たたけた: 判定の線で、結果の色に光って広がる
  return (
    <span
      className="absolute left-1/2 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
      style={{
        top,
        width: `${72 + note.age * 24}%`,
        opacity: fade,
        background: HIT_COLORS[note.state],
        boxShadow: `0 0 16px ${HIT_COLORS[note.state]}`,
      }}
    />
  );
}

export function SodatsuBandGame(props: GameProps) {
  const {
    phase,
    view,
    score,
    stage,
    gauge,
    result,
    judgement,
    popup,
    pressed,
    offset,
    setOffset,
    unavailable,
    start,
    tap,
    openCalibration,
    closeCalibration,
  } = useSodatsuBand(props);
  const soundOn = useSoundEnabled();

  // キーボード（F・J・K など）でもたたける
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const lane = LANES.findIndex((l) => (l.keys as readonly string[]).includes(event.key));
      if (lane < 0) return;
      event.preventDefault();
      tap(lane as Lane, event.timeStamp);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  const playing = phase === "playing" || phase === "over";
  const v = view;
  // 拍の頭で弾む
  const bounce = playing ? Math.max(0, 1 - v.beatPhase * 4) : 0;
  const complete = result !== null && result.maxStage >= MAX_STAGE;

  const onPad = (lane: Lane) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tap(lane, event.timeStamp);
  };

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-12rem))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-18rem))]">
      {/* 曲の部分・進み具合・段階 */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-extrabold text-primary">
          {v.section}
        </span>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200" role="img" aria-label="曲の進み具合">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${v.progress * 100}%` }} />
        </span>
        <span className="shrink-0 text-sm font-bold text-muted-foreground tabular-nums">
          バンド <span className="text-foreground">{stage}</span>/{MAX_STAGE}
        </span>
      </div>

      {/* ステージ */}
      <div
        // 画面の確認（Playwright）で、今の小節とノーツを読み取るための目印
        data-phase={phase}
        data-bar={v.bar}
        data-position={v.position.toFixed(4)}
        data-pattern={v.pattern.map((note) => `${note.slot}:${note.lane}`).join(",")}
        data-bar-ms={Math.round(v.barMs)}
        className="relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#4c1d95_0%,#312e81_45%,#1e1b4b_100%)] p-3 shadow-[0_10px_30px_-10px_rgba(30,27,75,0.6)] ring-1 ring-indigo-950/80 sm:p-4"
      >
        {phase === "calibrate" ? (
          <div className="rounded-2xl bg-background p-4">
            <RhythmCalibration offsetMs={offset} onChange={setOffset} onClose={closeCalibration} />
          </div>
        ) : (
          <>
            {/* バンドのメンバー（段階が上がるたびに1人ずつ加わる） */}
            <div className="grid grid-cols-6 gap-1">
              {STAGES.map((name, i) => {
                const member = MEMBERS[i];
                const Icon = member.icon;
                const joined = i < stage;
                return (
                  <div key={name} className="flex flex-col items-center gap-0.5">
                    <span
                      className={cn(
                        "flex size-9 items-center justify-center rounded-full transition-colors sm:size-11",
                        joined ? "text-white shadow-lg" : "bg-white/5 text-white/25 ring-1 ring-white/10",
                      )}
                      style={
                        joined
                          ? {
                              background: member.color,
                              boxShadow: `0 0 12px ${member.color}`,
                              transform: `translateY(${-4 * bounce}px)`,
                            }
                          : undefined
                      }
                    >
                      <Icon className="size-[18px] sm:size-5" />
                    </span>
                    <span
                      className={cn(
                        "text-[9px] font-bold whitespace-nowrap sm:text-[10px]",
                        joined ? "text-white" : "text-white/30",
                      )}
                    >
                      {name}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* そだちゲージ */}
            <div className="mt-2 flex items-center gap-2">
              <span className="shrink-0 text-[10px] font-bold text-white/70">そだちゲージ</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-amber-300 to-pink-400 transition-[width] duration-150"
                  style={{ width: `${gauge * 100}%` }}
                />
              </span>
            </div>

            {/* レーン */}
            <div className="relative mt-2 grid h-[clamp(170px,32dvh,280px)] grid-cols-3 overflow-hidden rounded-2xl bg-black/25 ring-1 ring-white/10">
              {LANES.map((lane, i) => (
                <div key={lane.name} className={cn("relative", i > 0 && "border-l border-white/10")}>
                  {pressed?.lane === i && (
                    <span
                      key={pressed.id}
                      aria-hidden
                      className="absolute inset-0 animate-flash"
                      style={{ background: `linear-gradient(to top, ${lane.color}88, transparent 70%)` }}
                    />
                  )}
                  {v.notes
                    .filter((note) => note.lane === i)
                    .map((note) => (
                      <Note key={note.key} note={note} />
                    ))}
                </div>
              ))}
              {/* 判定の線 */}
              <span
                className="pointer-events-none absolute inset-x-0 h-0.5 bg-white/80 shadow-[0_0_8px_white]"
                style={{ top: `${HIT_LINE}%`, opacity: 0.6 + 0.4 * bounce }}
              />
              {/* カウント */}
              {v.count && phase === "playing" && (
                <span
                  key={Math.floor(v.position * 4)}
                  className="pointer-events-none absolute inset-x-0 top-1/3 animate-result-pop text-center text-4xl font-black text-white motion-reduce:animate-none"
                >
                  {4 - Math.min(3, Math.floor(v.position * 4))}
                </span>
              )}
              {/* 判定 */}
              {judgement && phase === "playing" && (
                <span
                  key={judgement.id}
                  className="pointer-events-none absolute inset-x-0 top-[60%] animate-result-pop text-center text-base font-black motion-reduce:animate-none"
                  style={{ color: HIT_COLORS[judgement.hit], textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}
                >
                  {HIT_LABELS[judgement.hit]}
                </span>
              )}
            </div>

            {/* 楽器が入った・お休み */}
            {popup && (
              <div className="pointer-events-none absolute inset-x-0 top-[36%] z-20 flex justify-center">
                <span
                  key={popup.id}
                  className={cn(
                    "animate-result-pop rounded-2xl px-4 py-1.5 text-lg font-black whitespace-nowrap shadow-lg motion-reduce:animate-none",
                    popup.up ? "bg-white text-indigo-900" : "bg-slate-600 text-white",
                  )}
                >
                  {popup.text}
                </span>
              </div>
            )}

            {/* 始める前 */}
            {phase === "ready" && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-indigo-950/55 p-4 backdrop-blur-[2px]">
                <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
                  <span className="text-lg font-extrabold">そだつバンド</span>
                  <span className="text-sm text-muted-foreground">
                    落ちてくる音をたたいて、バンドの仲間を増やそう。うまく演奏するほど曲がにぎやかになる
                  </span>
                  {!soundOn && (
                    <span className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                      <VolumeX size={14} />
                      音を出すと遊びやすい（右上のボタン）
                    </span>
                  )}
                  {unavailable && (
                    <span className="text-xs font-bold text-rose-600">この端末では音を鳴らせませんでした</span>
                  )}
                  <Button type="button" size="lg" className="w-full" onClick={start}>
                    <Play className="size-4 fill-current" />
                    スタート
                  </Button>
                  <Button type="button" variant="outline" className="w-full" onClick={openCalibration}>
                    <SlidersHorizontal className="size-4" />
                    タイミング合わせ（{formatOffset(offset)}）
                  </Button>
                </div>
              </div>
            )}

            {phase === "over" && result && (
              <div
                aria-live="polite"
                className="absolute inset-0 z-30 flex items-center justify-center bg-indigo-950/55 p-4 backdrop-blur-[2px]"
              >
                <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center shadow-2xl motion-reduce:animate-none">
                  <span className="text-2xl font-extrabold text-primary">
                    {complete ? "バンド完成！" : "曲がおわった"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    いちばん大きくなったバンド{" "}
                    <span className="font-bold text-foreground">
                      {result.maxStage}/{MAX_STAGE}
                    </span>{" "}
                    人
                  </span>
                  <span className="flex gap-3 text-xs font-bold tabular-nums">
                    <span style={{ color: "#ca8a04" }}>PERFECT {result.counts.perfect}</span>
                    <span style={{ color: "#16a34a" }}>GREAT {result.counts.great}</span>
                    <span style={{ color: "#dc2626" }}>MISS {result.counts.miss}</span>
                  </span>
                  <span className="text-xl font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* パッド */}
      <div className="grid grid-cols-3 gap-2.5">
        {LANES.map((lane, i) => (
          <button
            key={lane.name}
            type="button"
            disabled={phase !== "playing"}
            onPointerDown={onPad(i as Lane)}
            className="relative flex h-20 touch-manipulation flex-col items-center justify-center rounded-3xl text-white shadow-[inset_0_-6px_0_rgba(0,0,0,0.2)] transition-transform select-none active:translate-y-1 active:shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] disabled:opacity-40 sm:h-24 [-webkit-touch-callout:none]"
            style={{ background: lane.color }}
          >
            <span className="text-2xl font-black">{lane.name}</span>
            <span className="text-xs font-bold text-white/80 pointer-coarse:hidden">{lane.keyLabel} キー</span>
          </button>
        ))}
      </div>
    </div>
  );
}
