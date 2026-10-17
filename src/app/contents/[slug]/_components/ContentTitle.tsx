import type { ContentDetail } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { FavoriteIconButton } from "@/components/common/FavoriteIconButton";

export function ContentTitle({ content }: { content: ContentDetail }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <Text as="p" variant="label" tone="inherit" className="text-sky-500">
          {content.category.name}
        </Text>
        <Text variant="title">{content.title}</Text>
      </div>
      <FavoriteIconButton contentId={content.id} iconSize={18} iconStrokeWidth={1.25} className="border-2" />
    </div>
  );
}
