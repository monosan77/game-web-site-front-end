"use client";

import { GameUnavailable } from "@/app/play/[slug]/_components/GameUnavailable";
import { PlayHeader } from "@/app/play/[slug]/_components/PlayHeader";
import { useRecordPlay } from "@/app/play/[slug]/_hooks/useRecordPlay";
import { findTool } from "@/app/play/[slug]/_tools/registry";

type ToolPlayViewProps = {
  slug: string;
  title: string;
};

// ツールの外枠（ヘッダーだけ）。ツール本体は slug で _tools/registry.ts から選ぶ
export function ToolPlayView({ slug, title }: ToolPlayViewProps) {
  const tool = findTool(slug);
  // 準備中（registry に登録のない）ツールは数えない
  useRecordPlay(slug, "TOOL", Boolean(tool));
  const ToolComponent = tool?.component;

  return (
    <div className="flex min-h-dvh flex-col bg-background" data-play-view>
      <PlayHeader slug={slug} title={title} sound={tool?.sound} />
      {ToolComponent ? (
        // data-testid は E2E テストでツール本体の場所を見つけるための目印
        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-4 py-6 sm:py-10" data-testid="tool-body">
          <ToolComponent />
        </div>
      ) : (
        <GameUnavailable slug={slug} />
      )}
    </div>
  );
}
