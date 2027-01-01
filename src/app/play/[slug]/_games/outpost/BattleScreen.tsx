"use client";

import {
  Boxes,
  Check,
  FastForward,
  Map as MapIcon,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Star,
  X,
  ZoomIn,
} from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { useBgm } from "@/app/play/[slug]/_sound/bgm";
import { BattlePanel, ChoiceNote, NextWave } from "@/app/play/[slug]/_games/outpost/BattlePanel";
import { DragDemo } from "@/app/play/[slug]/_games/outpost/Coach";
import { DIFFICULTIES, STAR_DELAY, STAR_STEP, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import { ENEMIES } from "@/app/play/[slug]/_games/outpost/enemies";
import type { Snapshot } from "@/app/play/[slug]/_games/outpost/logic";
import { STAR_RULE } from "@/app/play/[slug]/_games/outpost/progress";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import { SkillBar } from "@/app/play/[slug]/_games/outpost/SkillBar";
import { CHAPTERS, STAGES, type Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";
import type { UpgradeLevels } from "@/app/play/[slug]/_games/outpost/upgrades";
import { TOWERS } from "@/app/play/[slug]/_games/outpost/towers";
import { useBattle, type BattleView } from "@/app/play/[slug]/_games/outpost/useBattle";
import { songFor } from "@/app/play/[slug]/_games/outpost/music";
import { useMapGestures } from "@/app/play/[slug]/_games/outpost/useMapGestures";

const LANDSCAPE = "(orientation: landscape)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(LANDSCAPE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const isLandscape = () => window.matchMedia(LANDSCAPE).matches;

// reveal を付けると、1つずつ間をおいて出す（結果の画面）
export function Stars({ count, className, reveal }: { count: number; className?: string; reveal?: boolean }) {
  return (
    <span className="flex" role="img" aria-label={`★${count}`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className="relative">
          <Star className={cn("size-4 fill-[#3a3731] text-[#6b655a]", className)} />
          {n <= count && (
            <Star
              className={cn(
                "absolute inset-0 size-4 fill-[#ffb45e] text-[#ffb45e]",
                className,
                reveal && "animate-result-pop motion-reduce:animate-none",
              )}
              style={reveal ? { animationDelay: `${STAR_DELAY + (n - 1) * STAR_STEP}s` } : undefined}
            />
          )}
        </span>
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

const HUD_BUTTON = "flex h-10 min-w-11 items-center justify-center gap-0.5 px-1.5 text-sm whitespace-nowrap";
// マップの上の小さなボタン。絵の下に短い名前を付ける（外枠の一時停止と、作戦タイムを見分けられるように）
const MAP_BUTTON =
  "flex size-11 flex-col items-center justify-center gap-px text-[10px] leading-none whitespace-nowrap";
const NOTICE = "bg-[#1b1a18]/90 font-bold text-[#ded7c8] ring-1 ring-[#e0671c]";

// 今することの案内。はじめの砲台を置くまでは必ず出し、そのあとは迷いやすいところだけ出す
function guideOf(view: BattleView, stage: Stage): string | null {
  if (view.result) return null;
  if (view.dragging) return view.selected ? "指を離すと、ここに置きます" : "光っている区画まで運んでください";
  if (view.aiming) return "落とす場所を押してください（もう一度ボタンで自動）";
  if (view.choice) return view.selected ? null : "光っている区画を選んでください";
  if (view.selected) return null;
  if (view.hold) return "作戦タイム（止まったまま砲台を置けます）";
  if (view.towers === 0) return "砲台をドラッグして置こう";
  if (view.wave === 0) return "準備ができたら「迎撃開始」";
  if (stage === STAGES[0] && view.canGrow) return "置いた砲台を押すと、強化できます";
  return null;
}

export function BattleScreen(props: BattleScreenProps) {
  const { stage, difficulty, onRetry, onMap, onNext } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLSpanElement>(null);
  const swap = useSyncExternalStore(subscribe, isLandscape, () => false);
  const controls = useBattle({ board: boardRef, confirm: confirmRef }, { ...props, swap });
  const { view, unsupported, zoom, toggleHold, cycleSpeed, toggleZoom, buildChosen, clear, spotAt } = controls;
  const gestures = useMapGestures(boardRef, controls);
  const guide = guideOf(view, stage);
  const chapter = CHAPTERS.findIndex(({ stages }) => stages.includes(stage));
  const bossType = view.boss && ENEMIES[view.boss.kind];
  const { song, level } = songFor({
    chapter,
    wave: view.wave,
    waves: stage.waves.length,
    boss: bossType?.boss ?? null,
    over: view.result !== null,
  });
  useBgm(song, level, props.paused || view.hold);
  // 残りの耐久が少ない
  const danger = !view.result && view.lives <= 5;
  const choosing = view.choice !== null || (view.selected !== null && !view.tower);
  // 今の波に出る、中ボス・ボス
  const boss = stage.waves[view.wave - 1]?.map(({ kind }) => ENEMIES[kind]).find((type) => type.boss);
  const short = view.choice ? TOWERS[view.choice].cost - view.gold : 0;
  // 次の波の予告。砲台を選んでいるあいだは、その説明に替える
  const note = choosing ? (
    <ChoiceNote view={view} clear={clear} />
  ) : (
    <NextWave stage={stage} view={view} nextWave={controls.nextWave} />
  );

  return (
    // 戦場を画面いっぱいに広げ、情報はその上に重ねる。砲台のカードは、縦長の画面では下、横長の画面では右に置く
    <div
      ref={rootRef}
      data-testid="outpost-battle"
      data-wave={view.wave}
      data-result={view.result ?? ""}
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#1b1a18] select-none landscape:flex-row"
    >
      <div className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden">
        <div
          ref={boardRef}
          role="img"
          aria-label={`${stage.name}の戦場`}
          data-testid="outpost-board"
          {...gestures}
          className={cn(
            "absolute inset-0 touch-none [-webkit-touch-callout:none]",
            view.aiming ? "cursor-crosshair" : view.choice ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
          )}
        />
        {/* 画面のふちを少し暗くして、戦場に目を向けさせる */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_66%,rgb(18_14_10/0.42))]"
        />

        {danger && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(ellipse_at_center,transparent_58%,rgb(255_58_34/0.38))] motion-reduce:animate-none"
          />
        )}

        {/* 上のはし: 耐久・資材・波と、時間の操作 */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1.5 p-2">
          <div className="flex h-11 items-center gap-2.5 bg-[#1b1a18]/85 px-2.5">
            <span
              className={cn(
                "flex items-center gap-1 text-lg font-extrabold tabular-nums",
                danger ? "text-[#ff7a5c]" : "text-[#f3ede0]",
              )}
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
            <span className="flex flex-col text-[11px] leading-tight font-bold whitespace-nowrap text-[#cfc7b7] tabular-nums">
              <span>
                波 {view.wave}/{stage.waves.length}
              </span>
              <span>{DIFFICULTIES.find(({ key }) => key === difficulty)?.label}</span>
            </span>
          </div>
          <div className="pointer-events-auto flex shrink-0 gap-1">
            <button
              type="button"
              data-testid="outpost-hold"
              onClick={toggleHold}
              aria-pressed={view.hold}
              aria-label="作戦タイム"
              className={cn(view.hold ? PRIMARY : PLAIN, MAP_BUTTON)}
            >
              {view.hold ? (
                <Play className="size-4" fill="currentColor" />
              ) : (
                <Pause className="size-4" fill="currentColor" />
              )}
              {view.hold ? "再開" : "作戦"}
            </button>
            <button
              type="button"
              data-testid="outpost-speed"
              onClick={cycleSpeed}
              aria-label={`速さ ${view.speed}倍`}
              className={cn(PLAIN, MAP_BUTTON, view.speed > 1 && "text-[#ffb45e] ring-[#e0671c]")}
            >
              <FastForward className="size-4" fill="currentColor" />
              {view.speed}倍
            </button>
            <button type="button" onClick={onMap} aria-label="地図へ戻る" className={cn(PLAIN, MAP_BUTTON)}>
              <MapIcon className="size-4" />
              地図
            </button>
          </div>
        </div>

        {(zoom.canSwitch || zoom.close) && (
          <button
            type="button"
            data-testid="outpost-zoom"
            onClick={toggleZoom}
            aria-pressed={!zoom.close}
            className={cn(PLAIN, MAP_BUTTON, "absolute top-15 right-2")}
          >
            {zoom.close ? <Maximize className="size-4" /> : <ZoomIn className="size-4" />}
            {zoom.close ? "全体" : "拡大"}
          </button>
        )}

        <div className="absolute top-15 left-2">
          <SkillBar {...controls} />
        </div>

        <div className="pointer-events-none absolute inset-x-14 top-[3.75rem] flex flex-col items-center gap-1.5 text-center">
          {view.boss && bossType && (
            <div
              data-testid="outpost-boss"
              className="w-[calc(100%-0.75rem)] max-w-80 bg-[#1b1a18]/85 px-2.5 pt-1 pb-1.5"
            >
              <span className="flex items-baseline justify-between gap-2 text-xs font-extrabold text-[#ffb49a]">
                <span className="truncate">{bossType.name}</span>
                <span className="tabular-nums">{view.boss.rate}%</span>
              </span>
              <span className="mt-0.5 block h-2 bg-[#3a1a12]" aria-hidden>
                <span
                  className="block h-full bg-[#ff5a34] transition-[width] duration-200"
                  style={{ width: `${view.boss.rate}%` }}
                />
              </span>
            </div>
          )}
          <span aria-live="polite">
            {guide && <span className={cn(NOTICE, "block px-3 py-1.5 text-sm leading-snug")}>{guide}</span>}
          </span>
        </div>

        {/* 選んだ区画のそばに出す。場所は useBattle が毎コマ合わせる */}
        <div ref={confirmRef} className={cn("absolute top-0 left-0 flex gap-1", !view.ready && "invisible")}>
          <button
            type="button"
            data-testid="outpost-place"
            disabled={!view.ready || short > 0}
            onClick={() => view.choice && buildChosen(view.choice)}
            className={cn(PRIMARY, "flex h-11 items-center gap-1 px-4 text-base whitespace-nowrap shadow-lg")}
          >
            {short > 0 ? (
              <>
                <Boxes className="size-4" />
                あと{short}
              </>
            ) : (
              <>
                <Check className="size-5" strokeWidth={3} />
                置く
              </>
            )}
          </button>
          <button
            type="button"
            tabIndex={view.ready ? 0 : -1}
            onClick={clear}
            aria-label="置くのをやめる"
            className={cn(PLAIN, "flex size-11 items-center justify-center shadow-lg")}
          >
            <X className="size-5" />
          </button>
        </div>

        {!swap && <div className="absolute inset-x-2 bottom-2">{note}</div>}
        {unsupported && (
          <span className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center text-sm leading-relaxed font-bold text-[#ded7c8]">
            このブラウザでは3Dを表示できません。
            <br />
            ブラウザを新しくするか、設定で「ハードウェア アクセラレーション」をオンにしてください。
          </span>
        )}
        {view.wave > (props.snapshot?.wave ?? 0) && !view.result && (
          <span
            key={view.wave}
            className="pointer-events-none absolute inset-0 flex animate-stage-banner items-center justify-center motion-reduce:hidden"
          >
            <span className="border-y border-[#e0671c] bg-[#1b1a18]/85 px-10 py-2 text-2xl font-black tracking-widest text-[#ffe9d6]">
              {view.wave === stage.waves.length ? "最終波 接近" : `第${view.wave}波 接近`}
              {boss && (
                <span className="block text-center text-base tracking-normal text-[#ff8a5c]">
                  {boss.boss === "boss" ? "ボス" : "中ボス"} {boss.name}
                </span>
              )}
            </span>
          </span>
        )}
        {!props.snapshot && view.wave === 0 && !unsupported && (
          <span className="pointer-events-none absolute inset-0 flex animate-stage-banner items-center justify-center motion-reduce:hidden">
            <span className="border-y border-[#e0671c] bg-[#1b1a18]/85 px-10 py-3 text-center text-2xl font-black tracking-wide text-[#ffe9d6]">
              <span className="block text-sm tracking-widest text-[#ff9a5c]">
                第{chapter + 1}章 {CHAPTERS[chapter].name}
              </span>
              {stage.id} {stage.name}
            </span>
          </span>
        )}
        {view.result && view.settled && (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#12110f]/60 p-3">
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
                  <Stars count={view.stars} className="size-9" reveal />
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

      <div className="flex shrink-0 flex-col gap-2 pb-[env(safe-area-inset-bottom)] landscape:w-72 landscape:p-2 landscape:short:w-52 landscape:short:gap-1.5 landscape:short:p-1.5">
        <BattlePanel stage={stage} controls={controls} boardRef={boardRef} floatRef={floatRef} />
        {swap && note}
        {swap && (
          <p className={cn(MUTED, "mt-auto hidden text-xs leading-relaxed pointer-fine:not-short:block")}>
            1〜{stage.towers.length} 砲台 ・ 矢印と Enter で置く ・ N 次の波
            <br />
            {stage.skills.length > 0 && "Q W E 必殺技 ・ "}スペース 作戦 ・ P 一時停止 ・ ホイール 拡大
          </p>
        )}
      </div>

      {/* 運んでいる砲台。置ける区画の上では、マップの中に射程つきで見せる */}
      <span
        ref={floatRef}
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-20",
          !(view.dragging && !view.selected) && "invisible",
        )}
      >
        {view.choice && <Sprite tower={view.choice} className="absolute -top-20 -left-8 size-16 opacity-90" />}
      </span>
      {view.towers === 0 && view.wave === 0 && !choosing && !unsupported && (
        <DragDemo kind={stage.towers[0]} rootRef={rootRef} boardRef={boardRef} spotAt={spotAt} />
      )}
    </div>
  );
}

export const nextStageOf = (stage: Stage): Stage | null => STAGES[STAGES.indexOf(stage) + 1] ?? null;
