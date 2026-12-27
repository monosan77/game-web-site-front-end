"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { getOptOutChange } from "@/lib/analytics";

const subscribe = () => () => {};

const MESSAGES = {
  off: "このブラウザを、アクセス解析から外しました",
  on: "このブラウザを、アクセス解析に戻しました",
};

// ?ga=off / ?ga=on を付けて開いたときだけ、切り替わったことを知らせる（lib/analytics.ts）。ふだんは何も出さない
export function AnalyticsOptOutNotice() {
  const change = useSyncExternalStore(subscribe, getOptOutChange, () => null);
  const [closed, setClosed] = useState(false);
  if (!change || closed) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-lg">
      <p role="status" className="text-sm font-bold text-foreground">
        {MESSAGES[change]}
      </p>
      <Button variant="outline" size="sm" onClick={() => setClosed(true)}>
        閉じる
      </Button>
    </div>
  );
}
