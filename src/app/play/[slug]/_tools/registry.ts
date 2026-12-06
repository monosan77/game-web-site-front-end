"use client";

import dynamic from "next/dynamic";
import type { ToolDefinition } from "@/app/play/[slug]/_tools/types";

// コンテンツの slug ごとのツール本体。ブラウザに保存した設定（localStorage）を初期値に使うため、SSR せずクライアントでだけ描画する
const TOOLS: Record<string, ToolDefinition> = {
  "timer-stopwatch": {
    component: dynamic(
      () => import("@/app/play/[slug]/_tools/timerStopwatch/TimerStopwatchTool").then((mod) => mod.TimerStopwatchTool),
      { ssr: false },
    ),
  },
  roulette: {
    component: dynamic(() => import("@/app/play/[slug]/_tools/roulette/RouletteTool").then((mod) => mod.RouletteTool), {
      ssr: false,
    }),
    sound: true,
  },
  "team-split": {
    component: dynamic(
      () => import("@/app/play/[slug]/_tools/teamSplit/TeamSplitTool").then((mod) => mod.TeamSplitTool),
      {
        ssr: false,
      },
    ),
    sound: true,
  },
  warikan: {
    component: dynamic(() => import("@/app/play/[slug]/_tools/warikan/WarikanTool").then((mod) => mod.WarikanTool), {
      ssr: false,
    }),
  },
  "char-counter": {
    component: dynamic(
      () => import("@/app/play/[slug]/_tools/charCounter/CharCounterTool").then((mod) => mod.CharCounterTool),
      {
        ssr: false,
      },
    ),
  },
  "date-calc": {
    component: dynamic(() => import("@/app/play/[slug]/_tools/dateCalc/DateCalcTool").then((mod) => mod.DateCalcTool), {
      ssr: false,
    }),
  },
  wareki: {
    component: dynamic(() => import("@/app/play/[slug]/_tools/wareki/WarekiTool").then((mod) => mod.WarekiTool), {
      ssr: false,
    }),
  },
};

export function findTool(slug: string): ToolDefinition | undefined {
  return TOOLS[slug];
}

// 本体のあるツールの slug（E2E で、下書きも含めてすべてのツールを開くのに使う）
export const TOOL_SLUGS = Object.keys(TOOLS);
