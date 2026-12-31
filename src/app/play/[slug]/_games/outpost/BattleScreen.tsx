"use client";

import { Boxes, FastForward, Map as MapIcon, Pause, Play, RotateCcw, Shield, Star } from "lucide-react";
import { useRef, useSyncExternalStore, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { BattlePanel } from "@/app/play/[slug]/_games/outpost/BattlePanel";
import { DIFFICULTIES, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import type { Snapshot } from "@/app/play/[slug]/_games/outpost/logic";
import { STAR_RULE } from "@/app/play/[slug]/_games/outpost/progress";
import { STAGES, type Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";
import type { UpgradeLevels } from "@/app/play/[slug]/_games/outpost/upgrades";
import { useBattle } from "@/app/play/[slug]/_games/outpost/useBattle";

const LANDSCAPE = "(orientation: landscape)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(LANDSCAPE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const isLandscape = () => window.matchMedia(LANDSCAPE).matches;

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className="flex" role="img" aria-label={`★${count}`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-4",
            className,
            n <= count ? "fill-[#ffb45e] text-[#ffb45e]" : "fill-[#3a3731] text-[#6b655a]",
          )}
        />
      ))}
    </span>
  );
}

type BattleScreenProps = {
  stage: Stage;
  difficulty: DifficultyKey;
  upgrades: UpgradeLevels;
  snapshot: Snapshot | null;
  paused: boolean;
  onSave: (snapshot: Snapshot | null) => void;
  onWon: (stars: number) => void;
  onRetry: () => void;
  onMap: () => void;
  onNext: (() => void) | null;
};

const HUD_BUTTON = "flex h-9 min-w-11 items-center justify-center gap-0.5 px-1.5 text-sm whitespace-nowrap";
const NOTICE = "bg-[#1b1a18]/90 font-bold text-[#ded7c8] ring-1 ring-[#e0671c]";

export function BattleScreen(props: BattleScreenProps) {
  const { stage, difficulty, onRetry, onMap, onNext } = props;
  const boardRef = useRef<HTMLDivElement>(null);
  const swap = useSyncExternalStore(subscribe, isLandscape, () => false);
  const controls = useBattle(boardRef, { ...props, swap });
  const { view, unsupported, press, toggleHold, cycleSpeed } = controls;

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    press(event.clientX - rect.left, event.clientY - rect.top);
  };

  return (
    // 縦長の画面では盤の下に、横長の画面では盤の右に、情報と操作の欄を置く。--rest は盤のほかに必要な高さ
    <div
      data-testid="outpost-battle"
      data-wave={view.wave}
      data-result={view.result ?? ""}
      className="flex w-full flex-col bg-[#1b1a18] select-none [--rest:18rem] max-sm:-mx-2 max-sm:w-auto short:-my-1.5 short:[--rest:14.25rem] landscape:flex-row landscape:[--rest:8.5rem] landscape:short:[--rest:6rem]"
    >
      <div className="relative isolate h-[calc(100dvh_-_var(--rest))] min-h-[270px] w-full overflow-hidden landscape:h-auto landscape:min-h-[max(220px,calc(100dvh_-_var(--rest)))] landscape:w-auto landscape:min-w-0 landscape:flex-1">
        <div
          ref={boardRef}
          role="img"
          aria-label={`${stage.name}の戦場`}
          data-testid="outpost-board"
          onClick={handleClick}
          className="absolute inset-0 cursor-pointer touch-manipulation [-webkit-touch-callout:none]"
        />
        {/* 画面のふちを少し暗くして、戦場に目を向けさせる */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_62%,rgb(18_14_10/0.5))]"
        />
        {unsupported && (
          <span className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center text-sm leading-relaxed font-bold text-[#ded7c8]">
            このブラウザでは3Dを表示できません。
            <br />
            ブラウザを新しくするか、設定で「ハードウェア アクセラレーション」をオンにしてください。
          </span>
        )}
        {/* はじめての人向けの案内。1つ置くと消える */}
        {view.towers === 0 && view.wave === 0 && !view.selected && (
          <span className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
            <span className={cn(NOTICE, "animate-pulse px-4 py-2 text-sm motion-reduce:animate-none")}>
              空いた区画を押して、砲台を置こう
            </span>
          </span>
        )}
        {view.hold && !view.result && (
          <span className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <span className={cn(NOTICE, "px-3 py-1 text-xs")}>作戦タイム（止まったまま砲台を置けます）</span>
          </span>
        )}
        {view.wave > (props.snapshot?.wave ?? 0) && !view.result && (
          <span
            key={view.wave}
            className="pointer-events-none absolute inset-0 flex animate-stage-banner items-center justify-center motion-reduce:hidden"
          >
            <span className="border-y border-[#e0671c] bg-[#1b1a18]/85 px-10 py-2 text-2xl font-black tracking-widest text-[#ffe9d6]">
              {view.wave === stage.waves.length ? "最終波 接近" : `第${view.wave}波 接近`}
            </span>
          </span>
        )}
        {view.result && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#12110f]/60 p-3">
            <div
              aria-live="polite"
              className={cn(
                PLATE,
                "relative flex w-full max-w-72 animate-result-pop flex-col items-center gap-2.5 border-t-4 border-[#e0671c] px-5 py-5 text-center shadow-2xl motion-reduce:animate-none landscape:short:gap-1.5 landscape:short:py-3",
              )}
            >
              <span
                className={cn(
                  "text-2xl font-extrabold tracking-wide",
                  view.result === "won" ? "text-[#ffb45e]" : "text-[#ded7c8]",
                )}
              >
                {view.result === "won" ? "防衛成功" : "基地陥落"}
              </span>
              {view.result === "won" ? (
                <>
                  <Stars count={view.stars} className="size-9" />
                  <span className={cn(MUTED, "text-xs")}>
                    失った耐久 {view.lost}
                    <br />
                    {STAR_RULE}
                  </span>
                </>
              ) : (
                <span className={cn(MUTED, "text-sm")}>
                  {view.wave} / {stage.waves.length} 波まで守った
                  <br />
                  {stage.hint}
                </span>
              )}
              <div className="flex w-full flex-col gap-2">
                {view.result === "won" && onNext && (
                  <button type="button" onClick={onNext} className={cn(PRIMARY, HUD_BUTTON, "h-11")}>
                    次の戦場へ
                    <Play className="size-4" fill="currentColor" />
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={onRetry} className={cn(PLAIN, HUD_BUTTON, "h-11")}>
                    <RotateCcw className="size-4" />
                    もう一度
                  </button>
                  <button type="button" onClick={onMap} className={cn(PLAIN, HUD_BUTTON, "h-11")}>
                    <MapIcon className="size-4" />
                    地図・強化
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 p-1.5 landscape:w-60 landscape:shrink-0 landscape:gap-2 landscape:p-2">
        <div className="flex w-full items-center gap-2.5 px-1 landscape:flex-wrap landscape:px-0">
          <span
            className="flex items-center gap-1 text-lg font-extrabold text-[#f3ede0] tabular-nums"
            aria-label={`耐久 ${view.lives}`}
          >
            <Shield className="size-5 fill-[#8d3a22] text-[#ff7a4e]" />
            <span data-testid="outpost-lives">{view.lives}</span>
          </span>
          <span
            className="flex items-center gap-1 text-lg font-extrabold text-[#f3ede0] tabular-nums"
            aria-label={`資材 ${view.gold}`}
          >
            <Boxes className="size-5 text-[#ffb45e]" />
            <span data-testid="outpost-gold">{view.gold}</span>
          </span>
          <span className="flex flex-1 flex-col text-xs leading-tight font-bold whitespace-nowrap text-[#b3aa99] tabular-nums">
            <span>
              波 {view.wave}/{stage.waves.length}
            </span>
            <span className="landscape:short:hidden">{DIFFICULTIES.find(({ key }) => key === difficulty)?.label}</span>
          </span>
          <span className="flex gap-1.5 landscape:w-full">
            <button
              type="button"
              data-testid="outpost-hold"
              onClick={toggleHold}
              aria-pressed={view.hold}
              aria-label="作戦タイム"
              className={cn(view.hold ? PRIMARY : PLAIN, HUD_BUTTON, "landscape:flex-1")}
            >
              {view.hold ? (
                <Play className="size-4" fill="currentColor" />
              ) : (
                <Pause className="size-4" fill="currentColor" />
              )}
            </button>
            <button
              type="button"
              data-testid="outpost-speed"
              onClick={cycleSpeed}
              aria-label={`速さ ${view.speed}倍`}
              className={cn(PLAIN, HUD_BUTTON, "landscape:flex-1", view.speed > 1 && "text-[#ffb45e] ring-[#e0671c]")}
            >
              <FastForward className="size-4" fill="currentColor" />
              {view.speed}倍
            </button>
            <button
              type="button"
              onClick={onMap}
              aria-label="地図へ戻る"
              className={cn(PLAIN, HUD_BUTTON, "landscape:flex-1")}
            >
              <MapIcon className="size-4" />
            </button>
          </span>
        </div>
        <div className="w-full landscape:flex landscape:min-h-0 landscape:flex-1 landscape:flex-col">
          <BattlePanel stage={stage} controls={controls} />
        </div>
      </div>
    </div>
  );
}

export const nextStageOf = (stage: Stage): Stage | null => STAGES[STAGES.indexOf(stage) + 1] ?? null;
