import { Heart } from "lucide-react";
import type { ContentDetail } from "@/types/content";
import { Text } from "@/components/ui/Text";

export function ContentTitle({ content }: { content: ContentDetail }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <Text as="p" variant="label" tone="inherit" className="text-sky-500">
          {content.category.name}
        </Text>
        <Text variant="title">{content.title}</Text>
      </div>
      {/* TODO: 認証実装後に POST/DELETE /favorites と連携する */}
      <button
        type="button"
        aria-label="お気に入りに追加"
        className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-border transition-colors hover:bg-muted"
      >
        <Heart size={18} strokeWidth={1.25} absoluteStrokeWidth className="text-muted-foreground" />
      </button>
    </div>
  );
}
