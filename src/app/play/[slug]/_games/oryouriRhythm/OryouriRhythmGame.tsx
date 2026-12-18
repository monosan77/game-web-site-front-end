"use client";

import { useEffect, type PointerEvent } from "react";
import {
  CakeSlice,
  CookingPot,
  EggFried,
  Flame,
  HandPlatter,
  Heart,
  Pizza,
  Play,
  Salad,
  Sandwich,
  Slice,
  SlidersHorizontal,
  Soup,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";
import { KEYS, LIVES } from "@/app/play/[slug]/_games/oryouriRhythm/constants";
import type { RecipeIcon, StepKind } from "@/app/play/[slug]/_games/oryouriRhythm/logic";
import {
  useOryouriRhythm,
  type Hit,
  type Ring,
  type SheetNote,
} from "@/app/play/[slug]/_games/oryouriRhythm/useOryouriRhythm";
import { RhythmCalibration } from "@/app/play/[slug]/_games/rhythm/RhythmCalibration";
import { formatOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

const HIT_COLORS: Record<Hit, string> = { perfect: "#eab308", great: "#16a34a", miss: "#dc2626" };
const HIT_LABELS: Record<Hit, string> = { perfect: "PERFECT", great: "GREAT", miss: "MISS" };

// 作業ごとの見た目
const STEP_INFO: Record<StepKind, { label: string; sound: string; hint: string; icon: LucideIcon; color: string }> = {
  cut: { label: "切る", sound: "トントン", hint: "輪が重なったら押す", icon: Slice, color: "#f97316" },
  mix: { label: "混ぜる", sound: "くるくる", hint: "連打のところは、たくさん押す", icon: CookingPot, color: "#0ea5e9" },
  fry: {
    label: "焼く",
    sound: "ジュー → ポン",
    hint: "長いところは押したまま、点線の輪で離す",
    icon: Flame,
    color: "#ef4444",
  },
  plate: { label: "盛る", sound: "トン・トン", hint: "輪が重なったら押す", icon: HandPlatter, color: "#10b981" },
};

const RECIPE_ICONS: Record<RecipeIcon, LucideIcon> = {
  salad: Salad,
  egg: EggFried,
  soup: Soup,
  pizza: Pizza,
  sandwich: Sandwich,
  cake: CakeSlice,
};

// 近づいてくる輪（合図で、まんなかの丸にぴったり重なる）
function ApproachRing({ ring, color }: { ring: Ring; color: string }) {
  if (ring.state !== "ahead") {
    const hitColor = HIT_COLORS[ring.state];
    return (
      <span
        className="absolute inset-0 rounded-full border-[6px]"
        style={{ borderColor: hitColor, transform: `scale(${1 + ring.age * 0.5})`, opacity: 1 - ring.age }}
      />
    );
  }
  const scale = 1 + (1 - ring.progress) * 1.4;
  const release = ring.type === "release";
  return (
    <span
      className={cn("absolute inset-0 rounded-full", release ? "border-4 border-dashed" : "border-[5px]")}
      style={{
        borderColor: release ? "#7c2d12" : color,
        transform: `scale(${scale})`,
        opacity: Math.min(1, ring.progress * 2.5),
        boxShadow: release ? "0 0 8px rgba(124,45,18,0.35)" : undefined,
      }}
    />
  );
}

// レシピ譜（今の作業の2小節）の音
function SheetMark({ note, color, small = false }: { note: SheetNote; color: string; small?: boolean }) {
  const fill = note.state === "ahead" ? color : HIT_COLORS[note.state];
  const faded = note.state !== "ahead";
  if (note.kind === "tap") {
    return (
      <span
        className={cn(
          "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-white",
          small ? "size-2 ring-1" : "size-3 ring-2",
        )}
        style={{ left: `${note.from * 100}%`, background: fill, opacity: faded ? 0.55 : 1 }}
      />
    );
  }
  return (
    <span
      className={cn("absolute top-1/2 -translate-y-1/2 rounded-full ring-white", small ? "h-2 ring-1" : "h-3 ring-2")}
      style={{
        left: `${note.from * 100}%`,
        width: `${(note.to - note.from) * 100}%`,
        background:
          note.kind === "mash"
            ? `repeating-linear-gradient(135deg, ${fill} 0 5px, #ffffff 5px 8px)`
            : `linear-gradient(to right, ${fill}, ${fill}aa)`,
        opacity: faded ? 0.55 : 1,
      }}
    />
  );
}

export function OryouriRhythmGame(props: GameProps) {
  const {
    phase,
    view,
    score,
    failures,
    served,
    dishResult,
    result,
    judgement,
    pressed,
    offset,
    setOffset,
    unavailable,
    start,
    press,
    release,
    openCalibration,
    closeCalibration,
  } = useOryouriRhythm(props);
  const soundOn = useSoundEnabled();

  // キーボード（F・J）でも押せる。長押しはキーを押したまま
  useEffect(() => {
    const matches = (event: KeyboardEvent) => (KEYS as readonly string[]).includes(event.key);
    const onDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || !matches(event)) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      press(event.timeStamp);
    };
    const onUp = (event: KeyboardEvent) => {
      if (!matches(event)) return;
      release(event.timeStamp);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [press, release]);

  const v = view;
  const playing = phase === "playing" || phase === "over";
  const info = STEP_INFO[v.stepKind];
  const ToolIcon = info.icon;
  const DishIcon = RECIPE_ICONS[v.recipe.icon];
  const bounce = playing ? Math.max(0, 1 - v.beatPhase * 4) : 0;
  const nextColor = v.next ? STEP_INFO[v.next.kind].color : info.color;

  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    press(event.timeStamp);
  };
  const onUp = (event: PointerEvent<HTMLButtonElement>) => release(event.timeStamp);

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-12rem))] min-w-[260px] flex-col gap-2.5 sm:max-w-[min(100%,calc(100dvh-18rem))]">
      {/* 何皿目・料理・失敗できる残り */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-sm font-extrabold text-orange-700 tabular-nums">
          {v.dish + 1}皿目
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1 text-sm font-bold">
          <DishIcon className="size-4 shrink-0 text-orange-600" />
          <span className="truncate">{v.recipe.name}</span>
          <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{v.bpm} BPM</span>
        </span>
        <span className="flex shrink-0 items-center gap-0.5" aria-label={`あと ${LIVES - failures} 回失敗できる`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart
              key={i}
              size={16}
              className={i < LIVES - failures ? "fill-rose-500 text-rose-500" : "text-slate-300"}
            />
          ))}
        </span>
      </div>

      {/* キッチン */}
      <div
        // 画面の確認（Playwright）で、今の小節と音を読み取るための目印
        data-phase={phase}
        data-bar={v.bar}
        data-stage={v.stage}
        data-dish={v.dish}
        data-step-kind={v.stepKind}
        data-holding={v.holding !== null}
        data-mash={v.mash !== null}
        data-position={v.position.toFixed(4)}
        data-pattern={v.pattern
          .map((note) => (note.kind === "tap" ? `t:${note.slot}` : `${note.kind[0]}:${note.slot}:${note.end}`))
          .join(",")}
        data-bar-ms={Math.round(v.barMs)}
        className="relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#fff7ed_0%,#fed7aa_55%,#fb923c_100%)] p-3 shadow-[0_10px_30px_-12px_rgba(194,65,12,0.55)] ring-1 ring-orange-300 sm:p-4"
      >
        {phase === "calibrate" ? (
          <div className="rounded-2xl bg-background p-4">
            <RhythmCalibration offsetMs={offset} onChange={setOffset} onClose={closeCalibration} />
          </div>
        ) : (
          <>
            {/* 作業の順番 */}
            <div className="grid grid-cols-4 gap-1.5">
              {v.recipe.steps.map((kind, i) => {
                const step = STEP_INFO[kind];
                const Icon = step.icon;
                const current = v.stage === "cook" && v.step === i;
                const done = v.stage === "serve" || (v.stage === "cook" && i < v.step);
                return (
                  <span
                    key={i}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl py-1 text-xs font-extrabold transition-colors",
                      current ? "text-white shadow-md" : "bg-white/60 text-orange-900/70",
                      done && "opacity-50",
                    )}
                    style={current ? { background: step.color } : undefined}
                  >
                    <Icon className="size-3.5" />
                    {step.label}
                  </span>
                );
              })}
            </div>

            {/* レシピ譜（今の作業の2小節） */}
            <div className="relative mt-2 h-8 rounded-xl bg-white/80 ring-1 ring-orange-200">
              <div className="absolute inset-x-3 inset-y-0">
                {Array.from({ length: 9 }, (_, i) => (
                  <span
                    key={i}
                    className={cn("absolute inset-y-1.5 w-px", i % 4 === 0 ? "bg-orange-300" : "bg-orange-200/70")}
                    style={{ left: `${(i / 8) * 100}%` }}
                  />
                ))}
                {v.sheet.map((note) => (
                  <SheetMark key={note.key} note={note} color={info.color} />
                ))}
                {v.stage === "cook" && (
                  <span
                    className="absolute inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-orange-900/70"
                    style={{ left: `${v.playhead * 100}%` }}
                  />
                )}
              </div>
            </div>
            {/* 次の作業（先に見ておける） */}
            <div className="mt-1 flex h-5 items-center gap-1.5 opacity-80">
              <span className="w-[4.5rem] shrink-0 truncate text-[10px] font-extrabold text-orange-900/80">
                {v.next ? `つぎ: ${STEP_INFO[v.next.kind].label}` : ""}
              </span>
              <div className="relative h-full flex-1 rounded-lg bg-white/50">
                <div className="absolute inset-x-2 inset-y-0">
                  {v.next?.sheet.map((note) => (
                    <SheetMark key={note.key} note={note} color={nextColor} small />
                  ))}
                </div>
              </div>
            </div>

            {/* 調理台 */}
            <div className="relative mt-2 flex h-[clamp(170px,34dvh,300px)] items-center justify-center overflow-hidden rounded-2xl bg-white/45 ring-1 ring-orange-200">
              <div className="relative aspect-square h-[44%]">
                {v.rings.map((ring) => (
                  <ApproachRing key={ring.key} ring={ring} color={STEP_INFO[ring.kind].color} />
                ))}
                {/* 道具（まんなかの丸） */}
                <span
                  className="absolute inset-0 flex items-center justify-center rounded-full text-white shadow-lg"
                  style={{
                    background: info.color,
                    transform: `scale(${1 + 0.05 * bounce})`,
                    boxShadow: `0 0 ${12 + 10 * bounce}px ${info.color}88`,
                  }}
                >
                  <ToolIcon className="size-[46%]" strokeWidth={2.2} />
                </span>
                {pressed !== null && v.stage === "cook" && (
                  <span
                    key={pressed}
                    aria-hidden
                    className="absolute inset-0 animate-flash rounded-full bg-white motion-reduce:animate-none"
                  />
                )}
                {/* 長押しの進み */}
                {v.holding !== null && (
                  <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[14%] -rotate-90">
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#ffffff66" strokeWidth="6" />
                    <circle
                      cx="50"
                      cy="50"
                      r="46"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${v.holding * 289} 289`}
                    />
                  </svg>
                )}
              </div>

              {/* 長押し・連打の文字 */}
              {v.holding !== null && (
                <span className="pointer-events-none absolute inset-x-0 top-2 text-center text-lg font-black text-red-600">
                  ジュー…
                </span>
              )}
              {v.mash && (
                <span className="pointer-events-none absolute inset-x-0 top-2 flex flex-col items-center gap-1">
                  <span className="text-lg font-black text-sky-700 tabular-nums">
                    連打！ {v.mash.count}/{v.mash.target}
                  </span>
                  <span className="h-1.5 w-1/2 overflow-hidden rounded-full bg-sky-100">
                    <span
                      className="block h-full rounded-full bg-sky-500"
                      style={{ width: `${Math.min(1, v.mash.count / v.mash.target) * 100}%` }}
                    />
                  </span>
                </span>
              )}

              {/* 注文（カウント） */}
              {v.stage === "order" && phase === "playing" && (
                // 上の帯に出して、まんなかの丸と近づく輪は隠さない（最初の音の輪がカウントの間から見える）
                <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
                  <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-sm font-black text-orange-900 shadow">
                    <span className="text-[10px] font-bold text-orange-700">ご注文</span>
                    <DishIcon className="size-4" />
                    {v.recipe.name}
                    <span
                      key={Math.floor(v.position * 4)}
                      className="ml-1 inline-block w-5 animate-result-pop text-center text-xl text-orange-600 motion-reduce:animate-none"
                    >
                      {4 - Math.min(3, Math.floor(v.position * 4))}
                    </span>
                  </span>
                </div>
              )}

              {/* 判定 */}
              {judgement && phase === "playing" && (
                <span
                  key={judgement.id}
                  className="pointer-events-none absolute inset-x-0 bottom-7 animate-result-pop text-center text-base font-black motion-reduce:animate-none"
                  style={{ color: HIT_COLORS[judgement.hit], textShadow: "0 1px 2px rgba(255,255,255,0.9)" }}
                >
                  {HIT_LABELS[judgement.hit]}
                </span>
              )}
              {v.stage === "cook" && (
                <span className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[11px] font-bold text-orange-900/70">
                  {info.hint}
                </span>
              )}
            </div>

            {/* お皿の結果 */}
            {dishResult && (
              <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center">
                <span
                  key={dishResult.id}
                  className={cn(
                    "flex animate-result-pop items-center gap-2 rounded-2xl px-4 py-2 text-lg font-black whitespace-nowrap shadow-lg motion-reduce:animate-none",
                    dishResult.failed ? "bg-slate-600 text-white" : "bg-white text-orange-700",
                  )}
                >
                  {(() => {
                    const Icon = RECIPE_ICONS[dishResult.recipe.icon];
                    return <Icon className="size-6" />;
                  })()}
                  {dishResult.failed ? `${dishResult.recipe.name}、失敗…` : `${dishResult.rating}！`}
                  {dishResult.bonus > 0 && (
                    <span className="text-sm font-extrabold text-amber-600 tabular-nums">
                      +{dishResult.bonus.toLocaleString()}
                    </span>
                  )}
                </span>
              </div>
            )}

            {/* 始める前 */}
            {phase === "ready" && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-orange-950/45 p-4 backdrop-blur-[2px]">
                <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl">
                  <span className="text-lg font-extrabold">おりょうりリズム</span>
                  <span className="text-sm text-muted-foreground">
                    リズムに合わせて、切る・混ぜる・焼く・盛る。注文の料理をおいしく仕上げよう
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
                className="absolute inset-0 z-30 flex items-center justify-center bg-orange-950/45 p-4 backdrop-blur-[2px]"
              >
                <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center shadow-2xl motion-reduce:animate-none">
                  <span className="text-2xl font-extrabold text-primary">閉店！</span>
                  <span className="text-sm text-muted-foreground">
                    お出しした料理 <span className="font-bold text-foreground">{result.served}</span> 皿
                  </span>
                  <span className="flex gap-3 text-xs font-bold tabular-nums">
                    <span className="text-amber-600">大満足 {result.ratings["大満足"] ?? 0}</span>
                    <span className="text-green-600">満足 {result.ratings["満足"] ?? 0}</span>
                    <span className="text-sky-600">まあまあ {result.ratings["まあまあ"] ?? 0}</span>
                  </span>
                  <span className="flex gap-3 text-xs font-bold tabular-nums">
                    <span style={{ color: HIT_COLORS.perfect }}>PERFECT {result.counts.perfect}</span>
                    <span style={{ color: HIT_COLORS.great }}>GREAT {result.counts.great}</span>
                    <span style={{ color: HIT_COLORS.miss }}>MISS {result.counts.miss}</span>
                  </span>
                  <span className="text-xl font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ボタン */}
      <button
        type="button"
        disabled={phase !== "playing"}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
        onContextMenu={(event) => event.preventDefault()}
        className="relative flex h-20 touch-none flex-col items-center justify-center rounded-3xl text-white shadow-[inset_0_-6px_0_rgba(0,0,0,0.2)] transition-[transform,background-color] select-none active:translate-y-1 active:shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] disabled:opacity-40 sm:h-24 [-webkit-touch-callout:none]"
        style={{ background: info.color }}
        aria-label={`${info.label}（${info.sound}）`}
      >
        <span className="flex items-center gap-2 text-2xl font-black">
          <ToolIcon className="size-6" />
          {info.label}
        </span>
        <span className="text-xs font-bold text-white/85">
          {info.sound}
          <span className="pointer-coarse:hidden"> ・ F・J キー</span>
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {served} 皿できた
      </span>
    </div>
  );
}
