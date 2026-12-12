import type { Metadata } from "next";
import { AbyssGame } from "@/app/abyss/_game/AbyssGame";

// 開発中の大きめの新作「深淵の墓標」のゲームの画面（全画面）。仕様は doc-repo/06-games/abyss/README.md。
// 入口のページ（/abyss）の「潜る」から開く。パスは仮
export const metadata: Metadata = {
  title: "深淵の墓標（開発中）",
  robots: { index: false, follow: false },
};

export default function AbyssPlayPage() {
  return <AbyssGame />;
}
