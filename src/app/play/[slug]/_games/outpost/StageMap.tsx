import { Lock, Play, Star, TrendingUp, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Stars } from "@/app/play/[slug]/_games/outpost/BattleScreen";
import { DIFFICULTIES, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import type { Snapshot } from "@/app/play/[slug]/_games/outpost/logic";
import {
  freeStars,
  isCleared,
  isOpen,
  STAR_RULE,
  starsAt,
  totalStars,
  type Progress,
} from "@/app/play/[slug]/_games/outpost/progress";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import { StagePlan } from "@/app/play/[slug]/_games/outpost/StagePlan";
import { STAGES, type Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { ACCENT, CHOSEN, MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";

type StageMapProps = {
  progress: Progress;
  stage: Stage;
  difficulty: DifficultyKey;
  snapshot: Snapshot | null;
  onStage: (stage: Stage) => void;
  onDifficulty: (difficulty: DifficultyKey) => void;
  onStart: () => void;
  onResume: () => void;
  onShop: () => void;
};

// ステージと難易度を選ぶ画面
export function StageMap(props: StageMapProps) {
  const { progress, stage, difficulty, snapshot, onStage, onDifficulty, onStart, onResume, onShop } = props;
  const free = freeStars(progress);
  const enemies = [...new Set<EnemyKind>(stage.waves.flatMap((groups) => groups.map(({ kind }) => kind)))];
  const saved = snapshot && STAGES.find(({ id }) => id === snapshot.stageId);
  return (
    <div
      data-testid="outpost-map"
      className="flex flex-col gap-3 bg-[#1b1a18] p-3 text-[#ded7c8] landscape:short:grid landscape:short:grid-cols-2 landscape:short:items-start"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-lg leading-tight font-extrabold text-[#f3ede0]">
            <span className={cn(ACCENT, "block text-xs")}>第1章</span>
            赤砂の荒野
          </span>
          <span
            className="flex items-center gap-1 text-base font-extrabold tabular-nums"
            aria-label={`集めた★ ${totalStars(progress)}`}
          >
            <Star className="size-5 fill-[#ffb45e] text-[#ffb45e]" />
            {totalStars(progress)}/{STAGES.length * DIFFICULTIES.length * 3}
          </span>
          <button
            type="button"
            data-testid="outpost-shop-open"
            onClick={onShop}
            className={cn(PLAIN, "relative flex h-11 items-center gap-1 px-4 text-sm")}
          >
            <TrendingUp className="size-4" />
            基地の強化
            {free > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center bg-[#e0671c] px-1 text-xs text-[#16130f]">
                {free}
              </span>
            )}
          </button>
        </div>

        {saved && (
          <button
            type="button"
            data-testid="outpost-resume"
            onClick={onResume}
            className={cn(CHOSEN, "flex min-h-11 items-center justify-center gap-2 px-3 text-sm")}
          >
            <Undo2 className="size-4 shrink-0" />
            続きから: {saved.name}（第{snapshot.wave + 1}波の前）
          </button>
        )}

        {/* ステージの並び */}
        <div className="relative grid grid-cols-5 gap-1.5 py-1">
          <span className="absolute inset-x-10 top-7 border-t-2 border-dashed border-[#6b4a30]" aria-hidden />
          {STAGES.map((item, index) => {
            const open = isOpen(progress, index);
            const best = Math.max(...DIFFICULTIES.map(({ key }) => starsAt(progress, item.id, key)));
            return (
              <button
                key={item.id}
                type="button"
                data-testid="outpost-stage"
                disabled={!open}
                aria-pressed={item === stage}
                aria-label={`${item.id} ${item.name}${open ? "" : "（前のステージをクリアすると開く）"}`}
                onClick={() => onStage(item)}
                className="group relative flex cursor-pointer touch-manipulation flex-col items-center gap-1.5 outline-none disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex h-12 w-full max-w-16 items-center justify-center text-base font-black ring-1 ring-[#625d54] group-focus-visible:outline-3 group-focus-visible:outline-[#ffc48a]",
                    !open
                      ? "bg-[#1b1a18] text-[#8a8272]"
                      : item === stage
                        ? "bg-[#e0671c] text-[#16130f] ring-[#ffb45e]"
                        : isCleared(progress, item.id)
                          ? "bg-[#4a2d18] text-[#ffe9d6] ring-[#e0671c]"
                          : "bg-[#37342d]",
                  )}
                >
                  {open ? item.id : <Lock className="size-5" />}
                </span>
                <Stars count={best} />
              </button>
            );
          })}
        </div>
      </div>

      <div className={cn(PLATE, "flex flex-col gap-3 p-3 sm:flex-row landscape:flex-row")}>
        <div className="mx-auto w-full max-w-[270px] shrink-0 short:hidden">
          <StagePlan stage={stage} seed={STAGES.indexOf(stage)} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-base font-extrabold text-[#f3ede0]">{stage.name}</span>
          <span className={cn(MUTED, "text-sm leading-snug")}>{stage.hint}</span>
          <span className={cn(MUTED, "flex flex-wrap items-center text-xs font-bold sm:gap-0.5")}>
            出る敵
            {enemies.map((kind) => (
              <Sprite key={kind} enemy={kind} className="size-8 sm:size-9" />
            ))}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {DIFFICULTIES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === difficulty}
                onClick={() => onDifficulty(key)}
                className={cn(
                  key === difficulty ? CHOSEN : PLAIN,
                  "flex h-13 flex-col items-center justify-center gap-0.5 text-sm whitespace-nowrap",
                )}
              >
                {label}
                <Stars count={starsAt(progress, stage.id, key)} />
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="outpost-start"
            onClick={onStart}
            className={cn(PRIMARY, "flex h-12 items-center justify-center gap-2 text-base")}
          >
            <Play className="size-5" fill="currentColor" />
            出撃
          </button>
          <span className="text-center text-xs text-[#b3aa99]">{STAR_RULE}</span>
        </div>
      </div>
    </div>
  );
}
