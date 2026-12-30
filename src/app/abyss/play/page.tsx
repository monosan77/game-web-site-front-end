import type { Metadata } from "next";
import { AbyssGameLoader } from "@/app/abyss/_game/AbyssGameLoader";

// 大きめの新作「深淵の墓標」のゲームの画面（全画面）。仕様は doc-repo/06-games/abyss/README.md。
// 入口のページ（/abyss）の「潜る」から開く。ゲームの画面なので検索には載せない
export const metadata: Metadata = {
  title: "深淵の墓標",
  robots: { index: false, follow: false },
};

export default function AbyssPlayPage() {
  return <AbyssGameLoader />;
}
