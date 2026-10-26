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
  "jewel-match": {
    component: dynamic(() => import("@/app/play/[slug]/_games/jewelMatch/JewelMatchGame").then((mod) => mod.JewelMatchGame), {
      ssr: false,
    }),
    pausable: true,
    size: "wide",
    controls: {
      pointer: "クリックで選んで隣をクリック（ドラッグでも可）で入れ替え ・ スペースで一時停止",
      touch: "スワイプで入れ替え（タップで選んで隣をタップでも可）",
    },
  },
  minesweeper: {
    component: dynamic(() => import("@/app/play/[slug]/_games/minesweeper/MinesweeperGame").then((mod) => mod.MinesweeperGame), {
      ssr: false,
    }),
    pausable: true,
    size: "wide",
    controls: {
      pointer: "クリックで開ける ・ 右クリックで旗 ・ 数字をクリックでまとめて開ける ・ スペースで一時停止",
      touch: "タップで開ける ・ 長押しで旗（右上のボタンで切り替え） ・ 数字をタップでまとめて開ける",
    },
  },
  "block-drop": {
    component: dynamic(() => import("@/app/play/[slug]/_games/blockDrop/BlockDropGame").then((mod) => mod.BlockDropGame), {
      ssr: false,
    }),
    pausable: true,
    // スペースはハードドロップに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "wide",
    controls: {
      pointer: "← → で移動 ・ ↑ / X で右回転 ・ Z で左回転 ・ ↓ で速く落とす ・ スペースで一気に落とす ・ C でホールド ・ P で一時停止",
      touch: "下のボタンで操作（← → ↓ は押し続けると連続で動く）",
    },
  },
  "endless-jump": {
    component: dynamic(() => import("@/app/play/[slug]/_games/endlessJump/EndlessJumpGame").then((mod) => mod.EndlessJumpGame), {
      ssr: false,
    }),
    pausable: true,
    // スペースはジャンプに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "wide",
    controls: {
      pointer: "スペース / ↑ / クリックでジャンプ（長く押すと高く跳ぶ・空中でもう1回跳べる） ・ P で一時停止",
      touch: "タップでジャンプ（長く押すと高く跳ぶ・空中でもう1回跳べる）",
    },
  },
};

export function findGame(slug: string): GameDefinition | undefined {
  return GAMES[slug];
}
