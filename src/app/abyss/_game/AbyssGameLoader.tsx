"use client";

import dynamic from "next/dynamic";

// ゲーム本体は大きい（約 60KB）ため、別のファイルに分ける。分けないと、ホームや一覧に「潜る」のリンクが
// 見えただけで、ゲームを開かない人のブラウザも本体を先読みする
export const AbyssGameLoader = dynamic(() => import("@/app/abyss/_game/AbyssGame").then((mod) => mod.AbyssGame));
