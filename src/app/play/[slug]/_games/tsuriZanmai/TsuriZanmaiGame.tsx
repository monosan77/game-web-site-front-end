"use client";

import { useEffect, type PointerEvent } from "react";
import { Fish, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { FISH, HURRY_SECONDS, TIME_LIMIT } from "@/app/play/[slug]/_games/tsuriZanmai/constants";
import { FishArt } from "@/app/play/[slug]/_games/tsuriZanmai/FishArt";
import { pointsFor } from "@/app/play/[slug]/_games/tsuriZanmai/logic";
import { useTsuriZanmai } from "@/app/play/[slug]/_games/tsuriZanmai/useTsuriZanmai";

// 絵の座標（viewBox 100 × 120）
const ROD_TIP = { x: 34, y: 8 };
const BOBBER_X = 68;
const WATER_Y = 34;
const MISS_TEXT = {
  early: "はやすぎ！ 魚がにげた",
  late: "おそかった… にげられた",
  snap: "プツン！ 糸が切れた",
  escape: "にげられた…",
};
// 背景を泳ぐ魚（影）
const SHADOWS = [
  { y: 62, speed: 7, offset: 0, kind: FISH[2] },
  { y: 84, speed: -5, offset: 40, kind: FISH[3] },
  { y: 104, speed: 4, offset: 70, kind: FISH[5] },
];

export function TsuriZanmaiGame(props: GameProps) {
  const { view, start, press, release } = useTsuriZanmai(props);
  const { phase, reel, fish, result } = view;

  // スペースキー（押している間だけ巻く）
  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (event.key !== " " || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
    const onUp = (event: KeyboardEvent) => {
      if (event.key === " ") release();
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", release);
    };
  }, [press, release]);

  const onDown = (event: PointerEvent<HTMLElement>) => {
    if (phase === "ready" || phase === "over") return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    press();
  };

  const seconds = Math.ceil(view.timeLeft);
  const hurry = seconds <= HURRY_SECONDS && phase !== "ready" && phase !== "over";
  const reeling = phase === "reel";

  // うきの沈み
  const nibble = phase === "wait" && view.dipAt >= 0 && view.t - view.dipAt < 0.18 ? 1.6 : 0;
  const bobberDip = phase === "bite" ? 4 : nibble;
  // 巻いている魚の位置（距離が近いほど、うきの下から水面へ）
  const far = reeling ? Math.min(1.3, reel.distance / 100) : 0;
  const wiggle = reeling ? Math.sin(view.clock * (view.surge ? 30 : 12)) * (view.surge ? 2.2 : 0.8) : 0;
  const fishPos = { x: BOBBER_X - 6 + far * 22 + wiggle, y: WATER_Y + 8 + far * 55 };
  const lineEnd = reeling ? fishPos : { x: BOBBER_X, y: WATER_Y + bobberDip };
  const tension = reeling || (result?.type === "snap" && phase === "result") ? reel.tension : 0;

  const message =
    phase === "wait"
      ? "うきを見て… 沈んだら押す"
      : phase === "bite"
        ? "いまだ！"
        : reeling
          ? view.surge
            ? "あばれてる！ 張りに注意"
            : "押して巻く・離してゆるめる"
          : phase === "result" && result
            ? result.type === "catch"
              ? `${result.fish.kind.name}が釣れた！`
              : MISS_TEXT[result.type]
            : phase === "over"
              ? "タイムアップ"
              : "スタートを押してね";

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc((100dvh-17rem)*0.85))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc((100dvh-21rem)*0.85))]">
      {/* 残り時間・釣った数 */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <Timer size={18} className={hurry ? "text-rose-500" : "text-cyan-600"} />
        <span
          className={cn("w-7 shrink-0 text-lg font-black tabular-nums", hurry ? "text-rose-500" : "text-foreground")}
        >
          {seconds}
        </span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" aria-label="残り時間">
          <span
            className={cn("block h-full rounded-full", hurry ? "bg-rose-500" : "bg-cyan-500")}
            style={{ width: `${(view.timeLeft / TIME_LIMIT) * 100}%` }}
          />
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-cyan-700 tabular-nums">
          <Fish size={16} />
          {view.caught} 匹
        </span>
      </div>

      {/* 海 */}
      <div
        data-phase={phase}
        data-tension={Math.round(tension)}
        onPointerDown={onDown}
        onPointerUp={release}
        onPointerCancel={release}
        className="relative aspect-[5/6] w-full touch-none overflow-hidden rounded-3xl shadow-[0_12px_30px_-14px_rgba(8,145,178,0.7)] ring-1 ring-cyan-200 select-none [-webkit-touch-callout:none]"
      >
        <svg viewBox="0 0 100 120" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <linearGradient id="tsuri-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7dd3fc" />
              <stop offset="1" stopColor="#e0f2fe" />
            </linearGradient>
            <linearGradient id="tsuri-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#22d3ee" />
              <stop offset="0.5" stopColor="#0891b2" />
              <stop offset="1" stopColor="#164e63" />
            </linearGradient>
          </defs>
          <rect width="100" height={WATER_Y} fill="url(#tsuri-sky)" />
          <circle cx="86" cy="10" r="5" fill="#fde68a" />
          <rect y={WATER_Y} width="100" height={120 - WATER_Y} fill="url(#tsuri-sea)" />
          {/* 波 */}
          <path
            d={`M0 ${WATER_Y} ${Array.from({ length: 11 }, (_, i) => `Q${i * 10 + 5} ${WATER_Y - 1.4 + Math.sin(view.clock * 2 + i) * 0.5} ${i * 10 + 10} ${WATER_Y}`).join(" ")} V${WATER_Y + 3} H0 Z`}
            fill="#a5f3fc"
            opacity={0.7}
          />
          {/* 泳ぐ影 */}
          {SHADOWS.map((shadow, i) => {
            const x = ((((shadow.offset + view.clock * shadow.speed) % 140) + 140) % 140) - 20;
            return (
              <g key={i} opacity={0.18}>
                <FishArt
                  kind={{ ...shadow.kind, color: "#083344", belly: "#083344" }}
                  x={x}
                  y={shadow.y}
                  flip={shadow.speed < 0}
                />
              </g>
            );
          })}
          {/* 桟橋と人 */}
          <rect x="0" y={WATER_Y - 6} width="24" height="3" rx="0.6" fill="#92400e" />
          <rect x="4" y={WATER_Y - 3} width="2" height="10" fill="#78350f" />
          <rect x="18" y={WATER_Y - 3} width="2" height="10" fill="#78350f" />
          <circle cx="13" cy={WATER_Y - 17} r="3" fill="#fcd34d" />
          <path d={`M9 ${WATER_Y - 6} q4 -12 8 0 z`} fill="#0ea5e9" />
          <path d={`M8 ${WATER_Y - 19} h10 l-2 -3 h-6 z`} fill="#f97316" />
          {/* さお */}
          <line
            x1="14"
            y1={WATER_Y - 10}
            x2={ROD_TIP.x}
            y2={ROD_TIP.y + (reeling ? Math.min(6, reel.tension / 16) : 0)}
            stroke="#451a03"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* 糸 */}
          {phase !== "ready" && !(phase === "result" && result?.type !== "catch") && (
            <line
              x1={ROD_TIP.x}
              y1={ROD_TIP.y + (reeling ? Math.min(6, reel.tension / 16) : 0)}
              x2={lineEnd.x}
              y2={lineEnd.y}
              stroke={reeling && reel.tension > 75 ? "#e11d48" : "#f8fafc"}
              strokeWidth={reeling ? 0.5 + reel.tension / 220 : 0.35}
            />
          )}
          {/* うき */}
          {(phase === "wait" || phase === "bite") && (
            <g transform={`translate(${BOBBER_X} ${WATER_Y + bobberDip})`}>
              <ellipse cx="0" cy="0" rx="2" ry="2.6" fill="#ef4444" />
              <ellipse cx="0" cy="1.2" rx="2" ry="1.4" fill="#f8fafc" />
              <line x1="0" y1="2.6" x2="0" y2="20" stroke="#e0f2fe" strokeWidth="0.25" opacity="0.6" />
            </g>
          )}
          {phase === "bite" && (
            <text x={BOBBER_X} y={WATER_Y - 6} textAnchor="middle" fontSize="11" fontWeight="900" fill="#e11d48">
              !
            </text>
          )}
          {/* 巻いている魚 */}
          {reeling && <FishArt kind={fish.kind} x={fishPos.x} y={fishPos.y} flip />}
        </svg>

        {/* 釣れた */}
        {phase === "result" && result?.type === "catch" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-white/95 px-6 py-3 text-center shadow-xl motion-reduce:animate-none">
              <svg viewBox="-22 -10 44 20" className="h-16 w-36" aria-hidden>
                <FishArt kind={result.fish.kind} x={0} y={0} scale={1.4 / result.fish.kind.scale} />
              </svg>
              <span className="text-lg font-black text-slate-800">
                {result.fish.kind.name} <span className="text-base text-cyan-700">{result.fish.size}cm</span>
              </span>
              <span className="text-xl font-black text-emerald-600">+{result.points}</span>
            </div>
          </div>
        )}

        {/* 逃げた */}
        {phase === "result" && result && result.type !== "catch" && (
          <div className="pointer-events-none absolute inset-x-0 top-[42%] flex justify-center">
            <span className="animate-shake rounded-full bg-rose-500 px-4 py-1.5 text-sm font-black text-white shadow motion-reduce:animate-none">
              {MISS_TEXT[result.type]}
            </span>
          </div>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-cyan-950/40 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
              <span className="text-lg font-extrabold">つりざんまい</span>
              <span className="text-sm text-muted-foreground">
                うきが沈んだら押して合わせる。長押しで巻いて、糸が切れないように寄せよう
              </span>
              <Button type="button" size="lg" className="w-full" onClick={start}>
                <Play className="size-4 fill-current" />
                スタート
              </Button>
            </div>
          </div>
        )}

        {phase === "over" && (
          <div aria-live="polite" className="absolute inset-0 z-20 flex items-center justify-center bg-cyan-950/40 p-4">
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center shadow-2xl motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">タイムアップ！</span>
              <span className="text-sm font-bold text-cyan-700 tabular-nums">{view.caught} 匹 釣った</span>
              {view.best && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  いちばんの大物: {view.best.kind.name} {view.best.size}cm（{pointsFor(view.best)}点）
                </span>
              )}
              <span className="text-xl font-extrabold tabular-nums">{view.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      {/* 糸の張りと、押すボタン */}
      <div className="flex items-center gap-2">
        <div className="flex flex-1 flex-col gap-1">
          <span
            className={cn(
              "truncate text-xs font-extrabold",
              phase === "bite" || (reeling && view.surge) ? "text-rose-600" : "text-cyan-800",
            )}
          >
            {message}
          </span>
          <div className="relative h-3.5 overflow-hidden rounded-full bg-slate-200" aria-label="糸の張り">
            {/* 危ないところ */}
            <span className="absolute inset-y-0 left-[75%] w-[15%] bg-amber-200" />
            <span className="absolute inset-y-0 left-[90%] w-[10%] bg-rose-200" />
            <span
              className={cn(
                "absolute inset-y-0 left-0 rounded-full",
                tension >= 90 ? "bg-rose-500" : tension >= 75 ? "bg-amber-500" : "bg-cyan-500",
              )}
              style={{ width: `${Math.min(100, tension)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          disabled={phase === "ready" || phase === "over"}
          onPointerDown={onDown}
          onPointerUp={release}
          onPointerCancel={release}
          className={cn(
            "h-16 w-28 shrink-0 touch-none rounded-2xl text-lg font-black text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.2)] transition-colors select-none active:translate-y-0.5 disabled:opacity-50 [-webkit-touch-callout:none]",
            phase === "bite" ? "animate-pulse bg-rose-500" : "bg-cyan-600",
          )}
        >
          {phase === "bite" ? "あわせる！" : reeling ? "まく" : "あわせる"}
        </button>
      </div>
    </div>
  );
}
