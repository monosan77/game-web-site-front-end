import { ArrowLeft, RotateCcw, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { freeStars, type Progress } from "@/app/play/[slug]/_games/toride/progress";
import { Sprite } from "@/app/play/[slug]/_games/toride/Sprite";
import { TOWER_KINDS, type TowerKind } from "@/app/play/[slug]/_games/toride/towers";
import { UPGRADE_COSTS, UPGRADES, type UpgradeKey, type UpgradeLevels } from "@/app/play/[slug]/_games/toride/upgrades";

type UpgradeShopProps = {
  progress: Progress;
  onChange: (upgrades: UpgradeLevels) => void;
  onBack: () => void;
};

const isTower = (key: UpgradeKey): key is TowerKind & UpgradeKey => (TOWER_KINDS as readonly string[]).includes(key);
const MARKS: Partial<Record<UpgradeKey, string>> = { range: "🔭", gold: "💰", bounty: "💎", lives: "🏰" };

// ★を使って、ずっと続く強化を買う画面。いつでも無料でやり直せる
export function UpgradeShop({ progress, onChange, onBack }: UpgradeShopProps) {
  const free = freeStars(progress);
  const { upgrades } = progress;
  return (
    <div data-testid="toride-shop" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 cursor-pointer items-center gap-1 rounded-xl bg-slate-200 px-3 text-sm font-bold text-slate-800"
        >
          <ArrowLeft className="size-4" />
          地図
        </button>
        <span className="flex flex-1 items-center justify-center gap-1 text-base font-extrabold text-slate-900 tabular-nums">
          使える
          <Star className="size-5 fill-amber-400 text-amber-500" />
          {free}
        </span>
        <button
          type="button"
          onClick={() => onChange({})}
          disabled={Object.keys(upgrades).length === 0}
          className="flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 disabled:cursor-default disabled:opacity-40"
        >
          <RotateCcw className="size-4" />
          振り直す
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 landscape:grid-cols-2">
        {UPGRADES.map(({ key, name, text }) => {
          const level = upgrades[key] ?? 0;
          const cost = UPGRADE_COSTS[level];
          const max = level >= UPGRADE_COSTS.length;
          return (
            <div key={key} className="flex items-center gap-2 rounded-2xl bg-white p-2 ring-1 ring-slate-200">
              {isTower(key) ? (
                <Sprite tower={key} level={2} className="size-11 shrink-0" />
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center text-2xl" aria-hidden>
                  {MARKS[key]}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  {name}
                  <span className="flex gap-0.5" role="img" aria-label={`${level}段階`}>
                    {UPGRADE_COSTS.map((_, i) => (
                      <span
                        key={i}
                        className={cn("size-2 rounded-full", i < level ? "bg-amber-500" : "bg-slate-200")}
                      />
                    ))}
                  </span>
                </span>
                <span className="text-xs text-slate-600">{text(max ? level : level + 1)}</span>
              </span>
              <button
                type="button"
                data-testid="toride-buy"
                disabled={max || free < cost}
                aria-label={max ? `${name} 最大` : `${name}を強化 ★${cost}`}
                onClick={() => onChange({ ...upgrades, [key]: level + 1 })}
                className="flex h-10 min-w-14 cursor-pointer touch-manipulation items-center justify-center gap-0.5 rounded-xl bg-amber-400 px-2 text-sm font-extrabold text-amber-950 disabled:cursor-default disabled:bg-slate-100 disabled:text-slate-400"
              >
                {max ? (
                  "最大"
                ) : (
                  <>
                    <Star className="size-4" fill="currentColor" />
                    {cost}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
