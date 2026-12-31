import { ArrowLeft, Boxes, Radar, Recycle, RotateCcw, ShieldPlus, Star, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { freeStars, type Progress } from "@/app/play/[slug]/_games/outpost/progress";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import { MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";
import { TOWER_KINDS, type TowerKind } from "@/app/play/[slug]/_games/outpost/towers";
import {
  UPGRADE_COSTS,
  UPGRADES,
  type UpgradeKey,
  type UpgradeLevels,
} from "@/app/play/[slug]/_games/outpost/upgrades";

type UpgradeShopProps = {
  progress: Progress;
  onChange: (upgrades: UpgradeLevels) => void;
  onBack: () => void;
};

const isTower = (key: UpgradeKey): key is TowerKind => (TOWER_KINDS as readonly string[]).includes(key);
const MARKS: Record<Exclude<UpgradeKey, TowerKind>, LucideIcon> = {
  range: Radar,
  gold: Boxes,
  bounty: Recycle,
  lives: ShieldPlus,
};
function Mark({ of }: { of: Exclude<UpgradeKey, TowerKind> }) {
  const Icon = MARKS[of];
  return (
    <span className="flex size-11 shrink-0 items-center justify-center text-[#ffb45e]" aria-hidden>
      <Icon className="size-7" />
    </span>
  );
}

// ★を使って、ずっと続く強化を買う画面。いつでも無料でやり直せる
export function UpgradeShop({ progress, onChange, onBack }: UpgradeShopProps) {
  const free = freeStars(progress);
  const { upgrades } = progress;
  return (
    <div data-testid="outpost-shop" className="flex flex-col gap-3 bg-[#1b1a18] p-3 text-[#ded7c8]">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} className={cn(PLAIN, "flex h-10 items-center gap-1 px-3 text-sm")}>
          <ArrowLeft className="size-4" />
          地図
        </button>
        <span className="flex flex-1 items-center justify-center gap-1 text-base font-extrabold tabular-nums">
          使える
          <Star className="size-5 fill-[#ffb45e] text-[#ffb45e]" />
          {free}
        </span>
        <button
          type="button"
          onClick={() => onChange({})}
          disabled={Object.keys(upgrades).length === 0}
          className={cn(PLAIN, "flex h-10 items-center gap-1 px-3 text-sm")}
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
            <div key={key} className={cn(PLATE, "flex items-center gap-2 p-2")}>
              {isTower(key) ? <Sprite tower={key} level={2} className="size-11 shrink-0" /> : <Mark of={key} />}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-sm font-extrabold text-[#f3ede0]">
                  {name}
                  <span className="flex gap-0.5" role="img" aria-label={`${level}段階`}>
                    {UPGRADE_COSTS.map((_, i) => (
                      <span key={i} className={cn("h-2 w-3", i < level ? "bg-[#e0671c]" : "bg-[#4a463e]")} />
                    ))}
                  </span>
                </span>
                <span className={cn(MUTED, "text-xs")}>{text(max ? level : level + 1)}</span>
              </span>
              <button
                type="button"
                data-testid="outpost-buy"
                disabled={max || free < cost}
                aria-label={max ? `${name} 最大` : `${name}を強化 ★${cost}`}
                onClick={() => onChange({ ...upgrades, [key]: level + 1 })}
                className={cn(PRIMARY, "flex h-10 min-w-14 items-center justify-center gap-0.5 px-2 text-sm")}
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
