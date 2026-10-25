"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordVisit } from "@/lib/navigationHistory";

// 画面遷移を記録する（lib/navigationHistory.ts）。ルートレイアウトに1つだけ置く
export function NavigationTracker() {
  const pathname = usePathname();

  useEffect(() => {
    recordVisit(pathname);
  }, [pathname]);

  return null;
}
