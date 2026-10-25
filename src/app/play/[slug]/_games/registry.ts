"use client";

import dynamic from "next/dynamic";
import type { GameDefinition } from "@/app/play/[slug]/_games/types";

// コンテンツの slug ごとのゲーム本体。盤面の初期配置が乱数で決まりサーバーとクライアントで一致しないため、
// SSR せずクライアントでだけ描画する（ゲームごとにコードも分割される）
const GAMES: Record<string, GameDefinition> = {
  "2048": {
    component: dynamic(() => import("@/app/play/[slug]/_games/game2048/Game2048").then((mod) => mod.Game2048), {
      ssr: false,
    }),
    pausable: false,
    size: "compact",
    controls: {
      pointer: "矢印キー / WASD で移動",
      touch: "スワイプで移動",
    },
  },
  snake: {
    component: dynamic(() => import("@/app/play/[slug]/_games/snake/SnakeGame").then((mod) => mod.SnakeGame), {
      ssr: false,
    }),
    pausable: true,
    size: "wide",
    controls: {
      pointer: "矢印キー / WASD で操作 ・ スペースで一時停止",
      touch: "スワイプで操作",
    },
  },
  breakout: {
    component: dynamic(() => import("@/app/play/[slug]/_games/breakout/BreakoutGame").then((mod) => mod.BreakoutGame), {
      ssr: false,
    }),
    pausable: true,
    size: "wide",
    controls: {
      pointer: "マウス / ← → で操作 ・ クリック / ↑ で発射 ・ スペースで一時停止",
      touch: "ドラッグで操作 ・ タップで発射",
    },
  },
};

export function findGame(slug: string): GameDefinition | undefined {
  return GAMES[slug];
}
