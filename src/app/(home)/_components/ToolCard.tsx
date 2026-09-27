import Image from "next/image";
import Link from "next/link";
import type { ContentSummary } from "@/types/content";
import { ContentThumbnail } from "@/app/(home)/_components/ContentThumbnail";

export function ToolCard({ tool }: { tool: ContentSummary }) {
  return (
    <div className="flex h-[200px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-200 ease-out hover:scale-102 hover:shadow-md focus-within:scale-102 focus-within:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-within:scale-100">
      <div className="relative w-48 shrink-0">
        <ContentThumbnail src={tool.thumbnailUrl} alt={tool.title} sizes="192px" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-6">
        <p className="text-xs font-bold text-muted-foreground">ツール</p>
        <h3 className="text-base font-bold text-foreground">{tool.title}</h3>
        <p className="flex-1 text-sm text-muted-foreground">{tool.description}</p>

        <div className="flex items-center gap-2">
          <Link
            href={`/tools/${tool.slug}`}
            className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-slate-500 px-6 py-2 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Image src="/images/home/icon-open.svg" alt="" width={13} height={13} />
            開く
          </Link>
          {/* TODO: 認証実装後に POST/DELETE /favorites と連携する */}
          <button
            type="button"
            aria-label="お気に入りに追加"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted"
          >
            <Image src="/images/home/icon-heart.svg" alt="" width={15} height={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
