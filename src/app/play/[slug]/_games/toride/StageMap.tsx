import { Lock, Play, Star, TrendingUp, Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Stars } from "@/app/play/[slug]/_games/toride/BattleScreen";
import { DIFFICULTIES, type DifficultyKey } from "@/app/play/[slug]/_games/toride/constants";
import { drawCastle, drawField, fieldSize, toField } from "@/app/play/[slug]/_games/toride/drawField";
import type { EnemyKind } from "@/app/play/[slug]/_games/toride/enemies";
import type { Snapshot } from "@/app/play/[slug]/_games/toride/logic";
import {
  freeStars,
  isCleared,
  isOpen,
  STAR_RULE,
  starsAt,
  totalStars,
  type Progress,
} from "@/app/play/[slug]/_games/toride/progress";
import { Sprite } from "@/app/play/[slug]/_games/toride/Sprite";
import { STAGES, type Stage } from "@/app/play/[slug]/_games/toride/stages";

// ステージの地形の小さな絵
function StagePreview({ stage }: { stage: Stage }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = fieldSize(true);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawField(ctx, stage, true);
    const [x, y] = stage.paths[0][stage.paths[0].length - 1];
    const at = toField({ x, y }, true);
    drawCastle(ctx, at.x, at.y, 0);
  }, [stage]);
  return <canvas ref={ref} width={width * 2} height={height * 2} className="block w-full rounded-xl" aria-hidden />;
}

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
      data-testid="toride-map"
      className="flex flex-col gap-3 landscape:short:grid landscape:short:grid-cols-2 landscape:short:items-start"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-lg leading-tight font-extrabold text-slate-900">
            <span className="block text-xs text-primary">第1章</span>
            草原の王国
          </span>
          <span
            className="flex items-center gap-1 text-base font-extrabold text-slate-900 tabular-nums"
            aria-label={`集めた★ ${totalStars(progress)}`}
          >
            <Star className="size-5 fill-amber-400 text-amber-500" />
            {totalStars(progress)}/{STAGES.length * DIFFICULTIES.length * 3}
          </span>
          <button
            type="button"
            data-testid="toride-shop-open"
            onClick={onShop}
            className="relative flex h-11 cursor-pointer items-center gap-1 rounded-xl bg-amber-400 px-4 text-sm font-extrabold text-amber-950 shadow-sm"
          >
            <TrendingUp className="size-4" />
            砦の強化
            {free > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-xs text-white">
                {free}
              </span>
            )}
          </button>
        </div>

        {saved && (
          <button
            type="button"
            data-testid="toride-resume"
            onClick={onResume}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 px-3 text-sm font-extrabold text-emerald-900"
          >
            <Undo2 className="size-4 shrink-0" />
            続きから: {saved.name}（第{snapshot.wave + 1}波の前）
          </button>
        )}

        {/* ステージの並び */}
        <div className="relative grid grid-cols-5 gap-1.5 rounded-2xl bg-[linear-gradient(#bfe8a2,#93d36c)] px-2 py-3">
          <span className="absolute inset-x-10 top-[38px] border-t-4 border-dashed border-amber-100" aria-hidden />
          {STAGES.map((item, index) => {
            const open = isOpen(progress, index);
            const best = Math.max(...DIFFICULTIES.map(({ key }) => starsAt(progress, item.id, key)));
            return (
              <button
                key={item.id}
                type="button"
                data-testid="toride-stage"
                disabled={!open}
                aria-pressed={item === stage}
                aria-label={`${item.id} ${item.name}${open ? "" : "（前のステージをクリアすると開く）"}`}
                onClick={() => onStage(item)}
                className="relative flex cursor-pointer touch-manipulation flex-col items-center gap-1 disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex size-13 items-center justify-center rounded-full border-4 text-base font-black shadow",
                    !open
                      ? "border-slate-300 bg-slate-200 text-slate-500"
                      : item === stage
                        ? "scale-110 border-white bg-blue-600 text-white ring-3 ring-blue-600"
                        : isCleared(progress, item.id)
                          ? "border-white bg-emerald-500 text-white"
                          : "border-white bg-amber-400 text-amber-950",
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

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200 sm:flex-row landscape:flex-row">
        <div className="mx-auto w-full max-w-[250px] shrink-0 short:hidden">
          <StagePreview stage={stage} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-base font-extrabold text-slate-900">{stage.name}</span>
          <span className="text-sm leading-snug text-slate-600">{stage.hint}</span>
          <span className="flex flex-wrap items-center text-xs font-bold text-slate-600">
            出る敵
            {enemies.map((kind) => (
              <Sprite key={kind} enemy={kind} className="size-8" />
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
                  "flex h-13 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-sm font-extrabold whitespace-nowrap",
                  key === difficulty
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-700",
                )}
              >
                {label}
                <Stars count={starsAt(progress, stage.id, key)} />
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="toride-start"
            onClick={onStart}
            className="flex h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 text-base font-extrabold text-white shadow active:scale-[0.98]"
          >
            <Play className="size-5" fill="currentColor" />
            出陣
          </button>
          <span className="text-center text-xs text-slate-500">{STAR_RULE}</span>
        </div>
      </div>
    </div>
  );
}
