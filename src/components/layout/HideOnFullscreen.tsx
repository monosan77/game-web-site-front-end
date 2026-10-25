"use client";

import { usePathname } from "next/navigation";
import { FULLSCREEN_PATH_PREFIXES } from "@/constants/routes";

// 全画面の画面（プレイ画面）ではヘッダー・フッターを出さない。
// ルートレイアウトの Provider・ログインモーダルはプレイ画面でも使うため、レイアウトは分けずにここで出し分ける
export function HideOnFullscreen({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (FULLSCREEN_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }
  return children;
}
