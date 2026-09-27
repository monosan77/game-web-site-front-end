"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function HomeError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h2 className="text-xl font-bold text-foreground">コンテンツを読み込めませんでした</h2>
      <p className="text-sm text-muted-foreground">
        時間をおいてから、もう一度お試しください。
      </p>
      <Button onClick={() => unstable_retry()} className="rounded-2xl px-6">
        再読み込み
      </Button>
    </div>
  );
}
