import { Gauge, Satellite, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { SKILLS, type SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
import { CHOSEN, PLAIN } from "@/app/play/[slug]/_games/outpost/theme";
import type { useBattle } from "@/app/play/[slug]/_games/outpost/useBattle";

export const SKILL_ICONS: Record<SkillKey, LucideIcon> = { strike: Satellite, pulse: Zap, overdrive: Gauge };
const SHORT: Record<SkillKey, string> = { strike: "砲撃", pulse: "パルス", overdrive: "過給" };

// 必殺技のボタン。待っているあいだは、下から色がたまっていく
export function SkillBar({ view, castSkill }: Pick<ReturnType<typeof useBattle>, "view" | "castSkill">) {
  if (view.skills.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      {view.skills.map(({ key, left, usable }) => {
        const Icon = SKILL_ICONS[key];
        const { name, cooldown } = SKILLS[key];
        return (
          <button
            key={key}
            type="button"
            data-testid={`outpost-skill-${key}`}
            disabled={!usable}
            aria-pressed={view.aiming === key}
            aria-label={left > 0 ? `${name} あと${left}秒` : name}
            onClick={() => castSkill(key)}
            className={cn(
              view.aiming === key ? CHOSEN : PLAIN,
              "relative flex size-12 flex-col items-center justify-center gap-px overflow-hidden text-[10px] leading-none whitespace-nowrap",
              left === 0 && "text-[#ffd9a8] ring-[#e0671c]",
            )}
          >
            {left > 0 && (
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 bg-[#6b3514]"
                style={{ height: `${Math.max(0, 1 - left / cooldown) * 100}%` }}
              />
            )}
            <Icon className="relative size-5" />
            <span className="relative tabular-nums">{left > 0 ? left : SHORT[key]}</span>
          </button>
        );
      })}
    </div>
  );
}
