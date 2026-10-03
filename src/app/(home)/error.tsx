"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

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
      <Text variant="heading">コンテンツを読み込めませんでした</Text>
      <Text tone="muted">時間をおいてから、もう一度お試しください。</Text>
      <Button onClick={() => unstable_retry()}>再読み込み</Button>
    </div>
  );
}
