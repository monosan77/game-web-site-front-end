"use client";

import { Construction } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useLeavePlay } from "@/app/play/[slug]/_hooks/useLeavePlay";

// ゲーム本体（_games/registry.ts）・ツール本体（_tools/registry.ts）がまだ用意されていないコンテンツ
export function GameUnavailable({ slug }: { slug: string }) {
  const leavePlay = useLeavePlay(slug);

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <Construction size={40} className="text-muted-foreground" />
      <Text variant="heading">このコンテンツは準備中です</Text>
      <Text tone="muted">公開までもうしばらくお待ちください。</Text>
      <Button size="lg" onClick={leavePlay} className="mt-2 font-bold">
        戻る
      </Button>
    </div>
  );
}
