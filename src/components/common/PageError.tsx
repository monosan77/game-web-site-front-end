"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

type PageErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

// 各画面の error.tsx から使うエラー表示（API の取得失敗など）
export function PageError({ error, retry }: PageErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-4 py-24 sm:px-6 text-center">
      <Text variant="heading">コンテンツを読み込めませんでした</Text>
      <Text tone="muted">時間をおいてから、もう一度お試しください。</Text>
      <Button onClick={() => retry()}>再読み込み</Button>
    </div>
  );
}
