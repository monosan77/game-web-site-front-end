"use client";

import { Ticket, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_tools/useStoredState";
import { TAB_STORAGE_KEY } from "@/app/play/[slug]/_tools/teamSplit/constants";
import { DrawPanel } from "@/app/play/[slug]/_tools/teamSplit/DrawPanel";
import { NameSplitPanel } from "@/app/play/[slug]/_tools/teamSplit/NameSplitPanel";

type Tab = "draw" | "names";

const TABS: { value: Tab; label: string; Icon: typeof Users }[] = [
  { value: "draw", label: "くじ引きで分ける", Icon: Ticket },
  { value: "names", label: "名前で分ける", Icon: Users },
];

// 名前を入れずにすぐ使えるよう、くじ引き（回し引き）を最初に出す
export function TeamSplitTool() {
  const [tab, setTab] = useStoredState<Tab>(TAB_STORAGE_KEY, "draw");

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="分け方の切り替え" className="flex rounded-full bg-slate-200 p-1">
        {TABS.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-colors",
              tab === value ? "bg-card text-foreground shadow" : "text-muted-foreground",
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === "draw" ? <DrawPanel /> : <NameSplitPanel />}</div>
    </div>
  );
}
