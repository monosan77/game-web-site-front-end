import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import type { ContentSummary } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { EmptyMessage } from "@/app/(home)/_components/EmptyMessage";
import { ToolCard } from "@/components/common/ToolCard";

export function NewToolsSection({ tools }: { tools: ContentSummary[] }) {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Star size={20} className="text-primary" />
          <Text variant="heading">新着ツール</Text>
        </div>
        <Link
          href={ROUTES.contents("TOOL")}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          もっと見る
          <ChevronRight size={14} />
        </Link>
      </div>

      {tools.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-2">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <EmptyMessage>ツールはまだありません</EmptyMessage>
      )}
    </section>
  );
}
