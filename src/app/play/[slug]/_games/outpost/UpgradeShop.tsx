import {
  ArrowLeft,
  BatteryCharging,
  Boxes,
  Factory,
  Lock,
  Radar,
  Recycle,
  RotateCcw,
  ShieldPlus,
  Skull,
  Star,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { freeStars, isOpen, type Progress } from "@/app/play/[slug]/_games/outpost/progress";
import { SKILL_ICONS } from "@/app/play/[slug]/_games/outpost/SkillBar";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import { STAGES } from "@/app/play/[slug]/_games/outpost/stages";
import { MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";
import { TOWER_KINDS, type TowerKind } from "@/app/play/[slug]/_games/outpost/towers";
import {
  UPGRADE_COSTS,
  UPGRADE_GROUPS,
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
  ...SKILL_ICONS,
  recharge: BatteryCharging,
  range: Radar,
  evolve: Wrench,
  hunter: Skull,
  gold: Boxes,
  bounty: Recycle,
  supply: Truck,
  salvage: Factory,
  lives: ShieldPlus,
};
// その砲台・必殺技が、はじめて使えるようになるステージ
const firstStage = (key: UpgradeKey) =>
  STAGES.findIndex(({ towers, skills }) =>
    key === "recharge" ? skills.length > 0 : ([...towers, ...skills] as string[]).includes(key),
  );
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
      {UPGRADE_GROUPS.map(({ title, items }) => (
        <section key={title} className="flex flex-col gap-2">
          <h2 className="border-l-4 border-[#e0671c] pl-2 text-sm font-extrabold text-[#f3ede0]">{title}</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 landscape:grid-cols-2">
            {items.map(({ key, name, text }) => {
              const first = firstStage(key);
              const locked = first > 0 && !isOpen(progress, first);
              const level = upgrades[key] ?? 0;
              const cost = UPGRADE_COSTS[level];
              const max = level >= UPGRADE_COSTS.length;
              return (
                <div key={key} className={cn(PLATE, "flex items-center gap-2 p-2", locked && "opacity-60")}>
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
                    <span className={cn(MUTED, "text-xs")}>
                      {locked ? `${STAGES[first].id} に着くと使えます` : text(max ? level : level + 1)}
                    </span>
                  </span>
                  <button
                    type="button"
                    data-testid="outpost-buy"
                    disabled={locked || max || free < cost}
                    aria-label={max ? `${name} 最大` : `${name}を強化 ★${cost}`}
                    onClick={() => onChange({ ...upgrades, [key]: level + 1 })}
                    className={cn(PRIMARY, "flex h-10 min-w-14 items-center justify-center gap-0.5 px-2 text-sm")}
                  >
                    {locked ? (
                      <Lock className="size-4" />
                    ) : max ? (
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
        </section>
      ))}
    </div>
  );
}
