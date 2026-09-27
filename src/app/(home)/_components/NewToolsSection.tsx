import Image from "next/image";
import Link from "next/link";
import type { ContentSummary } from "@/types/content";
import { EmptyMessage } from "@/app/(home)/_components/EmptyMessage";
import { ToolCard } from "@/app/(home)/_components/ToolCard";

export function NewToolsSection({ tools }: { tools: ContentSummary[] }) {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image
            src="/images/home/icon-section-new-tools.svg"
            alt=""
            width={20}
            height={20}
          />
          <h2 className="text-xl font-bold text-foreground">新着ツール</h2>
        </div>
        <Link
          href="/tools"
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          もっと見る
          <Image
            src="/images/home/icon-chevron-right.svg"
            alt=""
            width={14}
            height={14}
          />
        </Link>
      </div>

      {tools.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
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
