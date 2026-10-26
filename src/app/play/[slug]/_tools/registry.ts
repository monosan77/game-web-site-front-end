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
};

export function findTool(slug: string): ToolDefinition | undefined {
  return TOOLS[slug];
}
