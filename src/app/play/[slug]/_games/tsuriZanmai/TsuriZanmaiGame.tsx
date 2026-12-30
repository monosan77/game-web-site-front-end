"use client";

import { useEffect, type PointerEvent } from "react";
import { Fish, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HURRY_SECONDS, TIME_LIMIT } from "@/app/play/[slug]/_games/tsuriZanmai/constants";
import { FishArt } from "@/app/play/[slug]/_games/tsuriZanmai/FishArt";
import { pointsFor } from "@/app/play/[slug]/_games/tsuriZanmai/logic";
import { BOBBER_X, Scene, WATER_Y } from "@/app/play/[slug]/_games/tsuriZanmai/Scene";
import { useTsuriZanmai } from "@/app/play/[slug]/_games/tsuriZanmai/useTsuriZanmai";

const MISS_TEXT = {
  early: "はやすぎ！ 魚がにげた",
  late: "おそかった… にげられた",
  snap: "プツン！ 糸が切れた",
  escape: "にげられた…",
};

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
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" role="img" aria-label="残り時間">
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
        <Scene
          clock={view.clock}
          lineVisible={phase !== "ready" && !(phase === "result" && result?.type !== "catch")}
          hooked={reeling ? { kind: fish.kind, x: fishPos.x, y: fishPos.y, tilt: 16 + wiggle * 4 } : null}
          tension={tension}
          bobber={{
            visible: phase === "wait" || phase === "bite",
            dip: bobberDip,
            rippleAge:
              phase === "bite" ? view.t % 0.7 : phase === "wait" && view.dipAt >= 0 ? view.t - view.dipAt : null,
            splashAge: phase === "wait" ? view.t : null,
          }}
          alert={reeling && reel.tension > 75}
        />
        {phase === "bite" && (
          <span
            className="pointer-events-none absolute flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-white text-2xl font-black text-rose-600 shadow-lg ring-2 ring-rose-500"
            style={{ left: `${BOBBER_X}%`, top: `${((WATER_Y - 14) / 120) * 100}%` }}
          >
            !
          </span>
        )}

        {/* 釣れた */}
        {phase === "result" && result?.type === "catch" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="flex animate-result-pop flex-col items-center gap-1 rounded-3xl bg-white/95 px-6 py-3 text-center shadow-xl motion-reduce:animate-none">
              <svg
                viewBox="-24 -11 48 22"
                className="h-20 w-40 rounded-2xl bg-[radial-gradient(120%_100%_at_50%_0%,#bfeaf5_0%,#5fb8d3_60%,#2b7fa3_100%)]"
                aria-hidden
              >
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
          <div className="relative h-3.5 overflow-hidden rounded-full bg-slate-200" role="img" aria-label="糸の張り">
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
