import Link from "next/link";
import { NEW_TOOLS } from "@/app/(home)/_constants/tools";
import { ToolCard } from "@/app/(home)/_components/ToolCard";

export function NewToolsSection() {
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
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
          <img
            src="/images/home/icon-chevron-right.svg"
            alt=""
            width={14}
            height={14}
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {NEW_TOOLS.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} />
        ))}
      </div>
    </section>
  );
}
