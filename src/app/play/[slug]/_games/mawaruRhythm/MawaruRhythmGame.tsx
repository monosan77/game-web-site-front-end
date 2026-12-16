"use client";

import { useEffect, type PointerEvent } from "react";
import { Heart, Play, SlidersHorizontal, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { LIVES, PADS } from "@/app/play/[slug]/_games/mawaruRhythm/constants";
import {
  useMawaruRhythm,
  type Hit,
  type Mark,
  type MawaruView,
} from "@/app/play/[slug]/_games/mawaruRhythm/useMawaruRhythm";
import { SLOTS, type Pad } from "@/app/play/[slug]/_games/rhythm/pattern";
import { RhythmCalibration } from "@/app/play/[slug]/_games/rhythm/RhythmCalibration";
import { formatOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

const HIT_COLORS: Record<Hit, string> = { perfect: "#facc15", great: "#4ade80", miss: "#f87171" };
const HIT_LABELS: Record<Hit, string> = { perfect: "PERFECT", great: "GREAT", miss: "MISS" };

// 盤の大きさ（viewBox 200×200 の中）。内側の輪がドン、外側の輪がカッ
const CENTER = 100;
const RINGS = [54, 80] as const;
const TICK_RADIUS = 94;

// 位置（0〜1）の角度。12時から時計回り
const pointAt = (position: number, radius: number) => {
  const angle = position * Math.PI * 2 - Math.PI / 2;
  return { x: CENTER + Math.cos(angle) * radius, y: CENTER + Math.sin(angle) * radius };
};

function RingMark({ mark }: { mark: Mark }) {
  const { x, y } = pointAt(mark.slot / SLOTS, RINGS[mark.pad]);
  const color = PADS[mark.pad].color;
  if (mark.state === "next") {
    return <circle cx={x} cy={y} r={6.5} fill={color} opacity={0.3} />;
  }
  if (mark.state === "ahead") {
    // 針が近づくと少し大きくなり、白いふちが光る
    const r = 7.5 + mark.approach * 2;
    return (
      <g>
        {mark.approach > 0 && <circle cx={x} cy={y} r={r + 3} fill="white" opacity={0.25 * mark.approach} />}
        <circle cx={x} cy={y} r={r} fill={color} stroke="white" strokeWidth={1.8} />
      </g>
    );
  }
  // 判定した: 結果の色の輪が広がって消える
  const hitColor = HIT_COLORS[mark.state];
  const fade = 1 - mark.age;
  if (mark.state === "miss") {
    return (
      <g opacity={fade}>
        <circle cx={x} cy={y} r={7} fill="rgba(15,23,42,0.6)" stroke={hitColor} strokeWidth={1.5} />
        <path
          d={`M${x - 3} ${y - 3} L${x + 3} ${y + 3} M${x + 3} ${y - 3} L${x - 3} ${y + 3}`}
          stroke={hitColor}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g opacity={fade}>
      <circle cx={x} cy={y} r={8 + mark.age * 10} fill="none" stroke={hitColor} strokeWidth={3 * fade + 0.5} />
      <circle cx={x} cy={y} r={7 * fade} fill={hitColor} />
    </g>
  );
}

// 回る盤
function Dial({
  view,
  playing,
  combo,
  multiplier,
}: {
  view: MawaruView;
  playing: boolean;
  combo: number;
  multiplier: number;
}) {
  const needle = pointAt(view.position, TICK_RADIUS + 2);
  // 拍の頭で真ん中が弾む
  const pulse = playing ? 1 + 0.08 * Math.max(0, 1 - view.beatPhase * 4) : 1;
  return (
    <svg viewBox="0 0 200 200" className="block size-full" aria-hidden>
      <defs>
        <radialGradient id="mawaru-face" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </radialGradient>
      </defs>
      <circle cx={CENTER} cy={CENTER} r={99} fill="url(#mawaru-face)" />
      {/* 輪（内側ドン・外側カッ） */}
      {RINGS.map((radius, pad) => (
        <circle
          key={radius}
          cx={CENTER}
          cy={CENTER}
          r={radius}
          fill="none"
          stroke={PADS[pad].color}
          strokeOpacity={view.pads === 1 && pad === 1 ? 0.08 : 0.2}
          strokeWidth={8}
        />
      ))}
      {/* 目盛り（拍は長く） */}
      {Array.from({ length: SLOTS }, (_, slot) => {
        const beat = slot % 4 === 0;
        const a = pointAt(slot / SLOTS, TICK_RADIUS - (beat ? 6 : 3));
        const b = pointAt(slot / SLOTS, TICK_RADIUS);
        return (
          <line
            key={slot}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="white"
            strokeOpacity={beat ? 0.6 : 0.25}
            strokeWidth={beat ? 2 : 1}
            strokeLinecap="round"
          />
        );
      })}
      {view.marks.map((mark) => (
        <RingMark key={mark.key} mark={mark} />
      ))}
      {/* 針 */}
      {playing && (
        <line
          x1={CENTER}
          y1={CENTER}
          x2={needle.x}
          y2={needle.y}
          stroke="white"
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 3px white)" }}
        />
      )}
      {/* 真ん中（コンボと倍率） */}
      <g transform={`translate(${CENTER} ${CENTER}) scale(${pulse})`}>
        <circle r={30} fill="#0f172a" stroke="white" strokeOpacity={0.3} strokeWidth={1.5} />
        {view.count && playing ? (
          <text textAnchor="middle" dy="0.35em" fontSize={24} fontWeight={900} fill="white">
            {4 - Math.min(3, Math.floor(view.position * 4))}
          </text>
        ) : (
          <>
            <text textAnchor="middle" y={-2} fontSize={combo >= 100 ? 17 : 20} fontWeight={900} fill="white">
              {combo}
            </text>
            <text textAnchor="middle" y={13} fontSize={8} fontWeight={700} fill="#c7d2fe">
              コンボ ×{multiplier.toFixed(1)}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

export function MawaruRhythmGame(props: GameProps) {
  const {
    phase,
    view,
    score,
    lives,
    combo,
    multiplier,
    maxCombo,
    judgement,
    popup,
    padPopups,
    offset,
    setOffset,
    unavailable,
    start,
    tap,
    openCalibration,
    closeCalibration,
  } = useMawaruRhythm(props);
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
  const v = view;

  const onPad = (pad: Pad) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tap(pad, event.timeStamp);
  };

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-16rem))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-25rem))]">
      {/* レベル・ライフ */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-extrabold text-primary">
          レベル {v.level}
        </span>
        <span className="flex-1" />
        <span className="flex items-center gap-0.5" aria-label={`ライフ のこり ${lives}`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart
              key={i}
              size={17}
              className={i < lives ? "fill-rose-500 text-rose-500" : "fill-slate-200 text-slate-300"}
            />
          ))}
        </span>
      </div>

      {/* ステージ */}
      <div
        // 画面の確認（Playwright）で、今の周と印を読み取るための目印
        data-phase={phase}
        data-bar={v.bar}
        data-position={v.position.toFixed(4)}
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
            <div className="relative mx-auto aspect-square w-full">
              <Dial view={v} playing={playing} combo={combo} multiplier={multiplier} />
              {/* 判定 */}
              {judgement && phase === "playing" && (
                <span
                  key={judgement.id}
                  className="pointer-events-none absolute top-[66%] left-1/2 -translate-x-1/2 animate-result-pop text-sm font-black sm:text-base whitespace-nowrap motion-reduce:animate-none"
                  style={{ color: HIT_COLORS[judgement.hit], textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}
                >
                  {HIT_LABELS[judgement.hit]}
                </span>
              )}
            </div>

            {/* レベルアップ */}
            {popup && (
              <div className="pointer-events-none absolute inset-x-0 top-[18%] z-20 flex justify-center">
                <span
                  key={popup.id}
                  className="animate-result-pop rounded-2xl bg-white px-5 py-2 text-2xl font-black whitespace-nowrap text-indigo-900 shadow-lg motion-reduce:animate-none"
                >
                  {popup.text}
                </span>
              </div>
            )}

            {/* 始める前 */}
            {phase === "ready" && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-indigo-950/55 p-4 backdrop-blur-[2px]">
                <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
                  <span className="text-lg font-extrabold">まわるリズム</span>
                  <span className="text-sm text-muted-foreground">
                    針が印に重なったらたたこう。内側の輪はドン、外側の輪はカッ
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
                    レベル <span className="font-bold text-foreground">{v.level}</span> ・ 最大{" "}
                    <span className="font-bold text-foreground">{maxCombo}</span> コンボ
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
              className="relative flex h-20 touch-manipulation flex-col items-center justify-center rounded-3xl text-white shadow-[inset_0_-6px_0_rgba(0,0,0,0.2)] transition-transform select-none active:translate-y-1 active:shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] disabled:opacity-40 sm:h-24 [-webkit-touch-callout:none]"
              style={{ background: pad.color }}
            >
              <span className="text-2xl font-black">{pad.name}</span>
              <span className="text-xs font-bold text-white/80">
                {disabled ? (
                  "レベル2から"
                ) : (
                  <>
                    {pad.ring}の輪<span className="pointer-coarse:hidden"> ・ {pad.keyLabel} キー</span>
                  </>
                )}
              </span>
              {popups.map((p) => (
                <span
                  key={p.id}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -top-3 animate-clear-score text-sm font-black",
                    p.hit === "miss" && "opacity-80",
                  )}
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
