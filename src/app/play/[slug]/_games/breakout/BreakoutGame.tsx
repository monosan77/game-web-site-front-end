"use client";

import { useRef } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { Confetti } from "@/app/play/[slug]/_games/Confetti";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { CLEAR_CONFETTI_COUNT, ITEM_STYLES } from "@/app/play/[slug]/_games/breakout/constants";
import { comboMultiplier, stageName } from "@/app/play/[slug]/_games/breakout/logic";
import { useBreakoutGame, type BreakoutHud } from "@/app/play/[slug]/_games/breakout/useBreakoutGame";

const MAX_LIVES_SHOWN = 3;

// 盤面の上に出す情報（ステージ・ライフ・コンボ）
function BreakoutStatus({ hud }: { hud: BreakoutHud }) {
  const multiplier = comboMultiplier(hud.combo);
  return (
    <div className="flex w-full items-center justify-between gap-3 text-sm">
      <span className="flex items-baseline gap-2 truncate">
        <span className="font-extrabold tracking-widest text-primary">STAGE {hud.stage}</span>
        <span className="truncate font-bold text-foreground">{stageName(hud.stage)}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        {multiplier > 1 && (
          <span
            key={hud.combo}
            className="animate-tile-pop rounded-full bg-primary px-2.5 py-0.5 text-xs font-extrabold text-primary-foreground motion-reduce:animate-none"
          >
            コンボ ×{multiplier}
          </span>
        )}
        <span className="flex items-center gap-0.5" role="img" aria-label={`ライフ ${hud.lives}`}>
          {Array.from({ length: Math.max(MAX_LIVES_SHOWN, hud.lives) }, (_, i) => (
            <Heart
              key={i}
              size={18}
              className={i < hud.lives ? "fill-rose-500 text-rose-500" : "fill-transparent text-slate-300"}
            />
          ))}
        </span>
      </span>
    </div>
  );
}

// 効いているアイテムの表示（盤面の左上に重ねる。盤面の上に出すと、出し入れのたびに盤面がずれるため）
function ActiveItems({ hud }: { hud: BreakoutHud }) {
  const badges = [
    hud.balls > 1 && { key: "multi", style: ITEM_STYLES.multi, text: `ボール ×${hud.balls}` },
    hud.wideSeconds > 0 && { key: "wide", style: ITEM_STYLES.wide, text: `ワイド ${hud.wideSeconds}s` },
    hud.pierceSeconds > 0 && { key: "pierce", style: ITEM_STYLES.pierce, text: `貫通 ${hud.pierceSeconds}s` },
  ].filter((badge) => badge !== false);
  if (badges.length === 0) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute top-3 left-3 flex flex-col items-start gap-1 sm:top-4 sm:left-4">
      {badges.map((badge) => (
        <span
          key={badge.key}
          className="rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums"
          style={{ backgroundColor: badge.style.color }}
        >
          {badge.style.symbol} {badge.text}
        </span>
      ))}
    </div>
  );
}

export function BreakoutGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, serving, over, pointerHandlers } = useBreakoutGame(canvasRef, props);
  const playing = !serving && !over && !props.paused;

  return (
    // 縦長の盤面が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」の 4/5 までにする
    <div className="mx-auto flex w-full max-w-[calc((100dvh_-_17rem)*0.8)] min-w-[280px] flex-col gap-2">
      <BreakoutStatus hud={hud} />

      <div
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-2xl bg-linear-to-b from-slate-700 to-slate-900 p-1.5 shadow-lg ring-1 ring-black/20 select-none sm:p-2",
          // プレイ中は PC のマウスカーソルを隠し、パドルに集中できるようにする
          playing && "pointer-fine:cursor-none",
        )}
        {...pointerHandlers}
        // スマホでは指を離したときでないと音を鳴らせるようにならないので、押したときと離したときの両方で呼ぶ
        onPointerDown={(event) => {
          primeAudio();
          pointerHandlers.onPointerDown(event);
        }}
        onPointerUp={(event) => {
          primeAudio();
          pointerHandlers.onPointerUp(event);
        }}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ブロック崩しの盤面"
          className="block aspect-[4/5] w-full rounded-xl"
        />

        <ActiveItems hud={hud} />

        {/* 今クリアしたら入るタイムボーナス。速くクリアするほど高い */}
        {!over && (
          <span
            className={cn(
              "pointer-events-none absolute top-3 right-3 rounded-full bg-black/45 px-2.5 py-0.5 text-xs font-extrabold tabular-nums shadow-sm ring-1 ring-white/10 sm:top-4 sm:right-4",
              hud.timeBonus > 0 ? "text-amber-300" : "text-slate-400",
            )}
          >
            ⏱ タイムボーナス {hud.timeBonus}
          </span>
        )}
        {/* ステージ到達の演出。表示して消える */}
        {/* ステージクリアの紙吹雪 */}
        {hud.stage > 1 && <Confetti key={`confetti-${hud.stage}`} count={CLEAR_CONFETTI_COUNT} />}
        {hud.stage > 1 && (
          <div
            key={hud.stage}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex animate-stage-banner flex-col items-center justify-center motion-reduce:hidden"
          >
            <span className="text-lg font-extrabold tracking-[0.3em] text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
              STAGE {hud.stage}
            </span>
            <span className="text-4xl font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              {stageName(hud.stage)}
            </span>
          </div>
        )}

        {serving && !over && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[18%] flex justify-center">
            <p className="animate-pulse rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-slate-900 shadow-lg motion-reduce:animate-none">
              <span className="hidden pointer-fine:inline">クリック / ↑キーで発射</span>
              <span className="pointer-fine:hidden">タップで発射</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
