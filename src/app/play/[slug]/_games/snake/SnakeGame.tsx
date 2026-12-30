"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { Text } from "@/components/ui/Text";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { DIFFICULTIES } from "@/app/play/[slug]/_games/snake/constants";
import { stageDefinition, type Difficulty } from "@/app/play/[slug]/_games/snake/logic";
import { useSnakeGame, type SnakeHud } from "@/app/play/[slug]/_games/snake/useSnakeGame";
import { useKeyboardDirection, useSwipeDirection } from "@/app/play/[slug]/_games/useDirectionControls";

function DifficultySelect({ value, onChange }: { value: Difficulty; onChange: (value: Difficulty) => void }) {
  const selected = DIFFICULTIES.find((d) => d.value === value);
  return (
    <div className="flex flex-col items-center gap-2">
      <div role="radiogroup" aria-label="難易度" className="flex rounded-full bg-muted p-1">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.value}
            type="button"
            role="radio"
            aria-checked={d.value === value}
            onClick={() => onChange(d.value)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-colors sm:px-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              d.value === value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {d.label}
          </button>
        ))}
      </div>
      <Text variant="label" tone="muted" className="font-normal">
        {selected?.description}
      </Text>
    </div>
  );
}

// 盤面の上に出す進み具合（ステージ・長さ・次のステージまでの残り）
function SnakeStatus({ hud }: { hud: SnakeHud }) {
  return (
    <div className="flex w-full items-center justify-between gap-3 text-sm">
      <span className="flex items-baseline gap-2 truncate">
        <span className="font-extrabold tracking-widest text-primary">STAGE {hud.stage}</span>
        <span className="truncate font-bold text-foreground">{stageDefinition(hud.stage).name}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3 text-muted-foreground">
        <span>
          長さ <span className="font-bold text-foreground tabular-nums">{hud.length}</span>
        </span>
        <span>
          次まで あと <span className="font-bold text-foreground tabular-nums">{hud.foodsToNextStage}</span> 個
        </span>
      </span>
    </div>
  );
}

export function SnakeGame(props: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { phase, hud, difficulty, canChangeDifficulty, changeDifficulty, handleDirection } = useSnakeGame(
    canvasRef,
    props,
  );
  useKeyboardDirection(handleDirection);
  // 指を離さずに曲がり続けられるよう、続けてスワイプできるようにする
  const swipeHandlers = useSwipeDirection(handleDirection, { continuous: true });

  return (
    <div className="flex w-full flex-col gap-2">
      <SnakeStatus hud={hud} />

      <div
        className={cn(
          "relative aspect-square w-full touch-none overflow-hidden rounded-2xl bg-linear-to-b from-slate-700 to-slate-900 shadow-lg ring-1 ring-black/20 select-none",
          phase === "over" && "animate-shake motion-reduce:animate-none",
        )}
        {...swipeHandlers}
        // スマホでは指を離したときでないと音を鳴らせるようにならないので、押したときと離したときの両方で呼ぶ
        onPointerDown={(event) => {
          primeAudio();
          swipeHandlers.onPointerDown(event);
        }}
        onPointerUp={() => {
          primeAudio();
          swipeHandlers.onPointerUp();
        }}
      >
        {/* iPhone の Safari は、aspect-square の要素の中で height: 100% を余白ごと計算し、下がはみ出す。
            余白は、上下左右の位置で大きさを決めた枠で付ける */}
        <div className="absolute inset-1.5 sm:inset-2">
          <canvas ref={canvasRef} role="img" aria-label="スネークの盤面" className="block size-full rounded-xl" />
        </div>

        {/* ステージ到達の演出。ゲームは止めずに表示して消える */}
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
              {stageDefinition(hud.stage).name}
            </span>
          </div>
        )}

        {phase === "ready" && canChangeDifficulty && !props.paused && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="pointer-events-auto flex flex-col items-center gap-4 rounded-3xl bg-background/90 px-6 py-5 text-center shadow-xl backdrop-blur-sm">
              <Text variant="subheading" as="h2">
                難易度を選んでスタート
              </Text>
              <DifficultySelect value={difficulty} onChange={changeDifficulty} />
              <Text variant="label" tone="muted">
                <span className="hidden pointer-fine:inline">矢印キーでスタート</span>
                <span className="pointer-fine:hidden">スワイプでスタート</span>
              </Text>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
