"use client";

import { useEffect, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Ear, Heart, Play, SlidersHorizontal, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { LIVES, PADS, SLOTS, TEACHER_COLOR } from "@/app/play/[slug]/_games/manekkoRhythm/constants";
import type { Pad } from "@/app/play/[slug]/_games/manekkoRhythm/logic";
import {
  useManekkoRhythm,
  type Hit,
  type ManekkoView,
  type Part,
} from "@/app/play/[slug]/_games/manekkoRhythm/useManekkoRhythm";
import { RhythmCalibration } from "@/app/play/[slug]/_games/rhythm/RhythmCalibration";
import { formatOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

const HIT_COLORS: Record<Hit, string> = { perfect: "#facc15", great: "#4ade80", miss: "#f87171" };
const HIT_LABELS: Record<Hit, string> = { perfect: "PERFECT", great: "GREAT", miss: "MISS" };

// キャラクター（せんせい・あなた）。拍に合わせて弾む
function Character({
  kind,
  active,
  beatPhase,
  hit,
  hitKey,
}: {
  kind: "teacher" | "you";
  active: boolean;
  beatPhase: number;
  hit: Pad | null;
  // たたくたびに変わる番号（輪の演出をやり直す）
  hitKey: number;
}) {
  // 拍の頭で縮んで、すぐ戻る
  const squash = active ? 1 - 0.12 * Math.max(0, 1 - beatPhase * 4) : 1;
  const color = kind === "teacher" ? TEACHER_COLOR : "#38bdf8";
  return (
    <div className="relative flex flex-col items-center">
      {hit !== null && (
        <span
          key={hitKey}
          aria-hidden
          className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 animate-dot-burst rounded-full border-4 motion-reduce:hidden"
          style={{ borderColor: PADS[hit].color }}
        />
      )}
      <svg
        viewBox="0 0 80 80"
        className="size-16 sm:size-20"
        style={{ transform: `scale(${2 - squash}, ${squash})`, transformOrigin: "50% 100%" }}
        aria-hidden
      >
        <ellipse cx="40" cy="76" rx="24" ry="4" fill="rgba(0,0,0,0.25)" />
        <circle cx="40" cy="44" r="30" fill={color} />
        <circle cx="40" cy="38" r="30" fill="rgba(255,255,255,0.18)" />
        <circle cx="30" cy="40" r="5" fill="#0f172a" />
        <circle cx="50" cy="40" r="5" fill="#0f172a" />
        <circle cx="31.5" cy="38.5" r="1.6" fill="white" />
        <circle cx="51.5" cy="38.5" r="1.6" fill="white" />
        <circle cx="22" cy="50" r="4" fill="#fb7185" opacity="0.5" />
        <circle cx="58" cy="50" r="4" fill="#fb7185" opacity="0.5" />
        {kind === "teacher" ? (
          <>
            {/* くちばしと、先生のめがね */}
            <path d="M34 50 L46 50 L40 58 Z" fill="#ea580c" />
            <circle cx="30" cy="40" r="9" fill="none" stroke="#0f172a" strokeWidth="2" />
            <circle cx="50" cy="40" r="9" fill="none" stroke="#0f172a" strokeWidth="2" />
            <path d="M39 40 L41 40" stroke="#0f172a" strokeWidth="2" />
            <path d="M32 14 Q40 4 48 14" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <path d="M33 52 Q40 58 47 52" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        )}
      </svg>
      <span className="mt-0.5 text-xs font-bold text-white/80">{kind === "teacher" ? "せんせい" : "あなた"}</span>
    </div>
  );
}

// 1小節の帯（4拍 × 4）。パッドごとに1行
// 拍のランプ（今の拍が光る。1拍目は大きい）。目でも拍が取れるようにする
function BeatLamps({
  part,
  position,
  beatPhase,
  active,
}: {
  part: Part;
  position: number;
  beatPhase: number;
  active: boolean;
}) {
  const current = active ? Math.min(3, Math.floor(position * 4)) : -1;
  const color = part === "call" ? TEACHER_COLOR : part === "response" ? "#38bdf8" : "#ffffff";
  // 拍の頭で大きく光って、すぐ落ち着く
  const pulse = 1 + 0.35 * Math.max(0, 1 - beatPhase * 3);
  return (
    <div className="flex items-center gap-2 self-center pb-6" aria-hidden>
      {[0, 1, 2, 3].map((beat) => (
        <span
          key={beat}
          className={cn("rounded-full", beat === 0 ? "size-4.5" : "size-3.5")}
          style={{
            background: beat === current ? color : "rgba(255,255,255,0.18)",
            boxShadow: beat === current ? `0 0 10px ${color}` : undefined,
            transform: beat === current ? `scale(${pulse})` : undefined,
          }}
        />
      ))}
    </div>
  );
}

function Strip({
  label,
  active,
  position,
  pads,
  children,
}: {
  label: string;
  active: boolean;
  position: number;
  pads: 1 | 2;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "w-14 shrink-0 text-right text-xs whitespace-nowrap font-bold",
          active ? "text-white" : "text-white/40",
        )}
      >
        {label}
      </span>
      <div
        className={cn(
          "relative flex-1 overflow-hidden rounded-lg ring-1 transition-colors",
          active ? "bg-white/10 ring-white/40" : "bg-white/[0.04] ring-white/10",
          pads === 2 ? "h-12" : "h-7",
        )}
      >
        {/* 拍の区切り */}
        {[1, 2, 3].map((beat) => (
          <span key={beat} className="absolute inset-y-0 w-px bg-white/15" style={{ left: `${beat * 25}%` }} />
        ))}
        {pads === 2 && <span className="absolute inset-x-0 top-1/2 h-px bg-white/10" />}
        {children}
        {active && (
          <span
            className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_white]"
            style={{ left: `${position * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

// 帯の上の印（位置 0〜1、パッドの行）
function Mark({
  position,
  pad,
  pads,
  color,
  cross,
}: {
  position: number;
  pad: Pad;
  pads: 1 | 2;
  color: string;
  cross?: boolean;
}) {
  const top = pads === 1 ? "50%" : pad === 0 ? "25%" : "75%";
  return (
    <span
      className="absolute flex size-4 -translate-x-1/2 -translate-y-1/2 animate-result-pop items-center justify-center rounded-full text-[10px] font-black text-white motion-reduce:animate-none"
      style={{ left: `${(position + 0.5 / SLOTS) * 100}%`, top, background: cross ? "transparent" : color, color }}
    >
      {cross ? "✕" : null}
    </span>
  );
}

export function ManekkoRhythmGame(props: GameProps) {
  const {
    phase,
    view,
    score,
    lives,
    cleared,
    popup,
    padPopups,
    offset,
    setOffset,
    unavailable,
    start,
    tap,
    openCalibration,
    closeCalibration,
  } = useManekkoRhythm(props);
  const soundOn = useSoundEnabled();

  // キーボード（F・J など）でもたたける
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const pad = PADS.findIndex((p) => (p.keys as readonly string[]).includes(event.key));
      if (pad < 0) return;
      event.preventDefault();
      tap(pad as Pad, event.timeStamp);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  const playing = phase === "playing" || phase === "over";
  const v: ManekkoView = view;
  const showCall = (index: number) =>
    index < v.played && (!v.earsOnly || (v.part === "call" && index === v.played - 1 && v.teacherHit !== null));
  const countNumber = v.part === "count" ? 4 - Math.min(3, Math.floor(v.position * 4)) : 0;

  const onPad = (pad: Pad) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tap(pad, event.timeStamp);
  };

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-14rem))] min-w-[260px] flex-col gap-2.5">
      {/* レベル・耳だけ・ライフ */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-extrabold text-primary">
          レベル {v.level}
        </span>
        {v.earsOnly && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
            <Ear size={13} />
            耳だけ
          </span>
        )}
        <span className="flex-1" />
        <span className="flex items-center gap-0.5" role="img" aria-label={`ライフ のこり ${lives}`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart
              key={i}
              size={18}
              className={i < lives ? "fill-rose-500 text-rose-500" : "fill-slate-200 text-slate-300"}
            />
          ))}
        </span>
      </div>

      {/* ステージ */}
      <div
        // 画面の確認（Playwright）で、今の小節とお手本を読み取るための目印
        data-phase={phase}
        data-part={v.part}
        data-pattern={v.pattern.map((note) => `${note.slot}:${note.pad}`).join(",")}
        data-bar-ms={Math.round(v.barMs)}
        className="relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#4c1d95_0%,#312e81_45%,#1e1b4b_100%)] p-3 shadow-[0_10px_30px_-10px_rgba(30,27,75,0.6)] ring-1 ring-indigo-950/80 sm:p-4"
      >
        {phase === "calibrate" ? (
          <div className="rounded-2xl bg-background p-4">
            <RhythmCalibration offsetMs={offset} onChange={setOffset} onClose={closeCalibration} />
          </div>
        ) : (
          <>
            <div className="relative flex items-end justify-around pt-8 pb-3">
              {/* 吹き出し */}
              {playing && v.part !== "count" && (
                <span
                  key={v.part}
                  className={cn(
                    "absolute top-0 animate-result-pop rounded-full px-3 py-1 text-sm font-extrabold whitespace-nowrap shadow motion-reduce:animate-none",
                    v.part === "call"
                      ? "left-[10%] bg-amber-300 text-amber-950"
                      : "right-[10%] bg-sky-300 text-sky-950",
                  )}
                >
                  {v.part === "call" ? "きいてね♪" : "まねして！"}
                </span>
              )}
              {playing && v.part === "count" && phase === "playing" && (
                <span
                  key={countNumber}
                  className="absolute top-0 left-1/2 -translate-x-1/2 animate-result-pop text-3xl font-black text-white motion-reduce:animate-none"
                >
                  {countNumber}
                </span>
              )}
              <Character
                kind="teacher"
                active={playing && v.part !== "response"}
                beatPhase={v.beatPhase}
                hit={v.teacherHit}
                hitKey={v.played}
              />
              <BeatLamps part={v.part} position={v.position} beatPhase={v.beatPhase} active={phase === "playing"} />
              <Character
                kind="you"
                active={playing && v.part !== "call"}
                beatPhase={v.beatPhase}
                hit={null}
                hitKey={0}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Strip label="おてほん" active={playing && v.part === "call"} position={v.position} pads={v.pads}>
                {v.pattern.map((note, i) =>
                  showCall(i) ? (
                    <Mark
                      key={`${note.slot}-${note.pad}`}
                      position={note.slot / SLOTS}
                      pad={note.pad}
                      pads={v.pads}
                      color={PADS[note.pad].color}
                    />
                  ) : null,
                )}
                {v.earsOnly && v.part === "response" && (
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white/40">
                    ？ 音を思い出して
                  </span>
                )}
              </Strip>
              <Strip label="あなた" active={playing && v.part === "response"} position={v.position} pads={v.pads}>
                {v.part === "response" &&
                  v.taps.map((t) => (
                    <Mark
                      key={t.id}
                      position={Math.min(t.position, 1 - 1 / SLOTS)}
                      pad={t.pad}
                      pads={v.pads}
                      color={HIT_COLORS[t.hit]}
                      cross={t.hit === "miss"}
                    />
                  ))}
              </Strip>
            </div>

            {/* フレーズの結果・レベルアップ */}
            {popup && (
              <div className="pointer-events-none absolute inset-x-0 top-[30%] z-20 flex justify-center">
                <span
                  key={popup.id}
                  className={cn(
                    "animate-result-pop rounded-2xl px-5 py-2 text-2xl font-black whitespace-nowrap shadow-lg motion-reduce:animate-none",
                    popup.kind === "perfect" && "bg-yellow-300 text-yellow-950",
                    popup.kind === "clear" && "bg-emerald-300 text-emerald-950",
                    popup.kind === "miss" && "bg-rose-400 text-white",
                    popup.kind === "level" && "bg-white text-indigo-900",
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
                  <span className="text-lg font-extrabold">まねっこリズム</span>
                  <span className="text-sm text-muted-foreground">
                    せんせいのリズムを聞いて、次の小節で同じようにたたこう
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

            {phase === "over" && (
              <div
                aria-live="polite"
                className="absolute inset-0 z-30 flex items-center justify-center bg-indigo-950/55 p-4 backdrop-blur-[2px]"
              >
                <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-8 py-5 text-center shadow-2xl motion-reduce:animate-none">
                  <span className="text-2xl font-extrabold text-primary">おしまい</span>
                  <span className="text-sm text-muted-foreground">
                    レベル <span className="font-bold text-foreground">{v.level}</span> ・ まねできた{" "}
                    <span className="font-bold text-foreground">{cleared}</span> 回
                  </span>
                  <span className="text-xl font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* パッド */}
      <div className="grid grid-cols-2 gap-3">
        {PADS.map((pad, i) => {
          const disabled = playing && v.pads === 1 && i === 1;
          const popups = padPopups.filter((p) => p.pad === i);
          return (
            <button
              key={pad.name}
              type="button"
              disabled={phase !== "playing" || disabled}
              onPointerDown={onPad(i as Pad)}
              className="relative flex h-24 touch-manipulation flex-col items-center justify-center rounded-3xl text-white shadow-[inset_0_-6px_0_rgba(0,0,0,0.2)] transition-transform select-none active:translate-y-1 active:shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] disabled:opacity-40 sm:h-28 [-webkit-touch-callout:none]"
              style={{ background: pad.color } as CSSProperties}
            >
              <span className="text-2xl font-black">{pad.name}</span>
              <span className="text-xs font-bold text-white/80">
                {disabled ? "レベル3から" : <span className="pointer-coarse:hidden">{pad.keyLabel} キー</span>}
              </span>
              {popups.map((p) => (
                <span
                  key={p.id}
                  aria-hidden
                  className="pointer-events-none absolute -top-3 animate-clear-score text-sm font-black"
                  style={{ color: HIT_COLORS[p.hit], textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                >
                  {HIT_LABELS[p.hit]}
                </span>
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
