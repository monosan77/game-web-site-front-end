"use client";

import { Provider } from "jotai";

// サーバー側でリクエストをまたいで状態が共有されないよう、Provider ごとにストアを分ける
export function JotaiProvider({ children }: { children: React.ReactNode }) {
  return <Provider>{children}</Provider>;
}
