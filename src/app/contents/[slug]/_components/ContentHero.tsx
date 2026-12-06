import type { ContentDetail } from "@/types/content";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { Text } from "@/components/ui/Text";
import { isNewContent } from "@/utils/content";

export function ContentHero({ content }: { content: ContentDetail }) {
  return (
    <div className="relative h-[200px] w-full overflow-hidden rounded-3xl sm:h-[280px]">
      <ContentThumbnail
        src={content.thumbnailUrl}
        alt={content.title}
        sizes="(min-width: 1024px) 808px, 100vw"
        preload
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/40 via-transparent via-50% to-transparent" />
      {content.publishedAt === null && (
        // 下書き: 一覧・検索に出ていない（作った人が本番で確かめるためのもの）
        <Text
          variant="label"
          tone="inherit"
          className="absolute left-5 top-5 rounded-full bg-amber-500 px-3 py-1 text-white drop-shadow-lg"
        >
          下書き
        </Text>
      )}
      {isNewContent(content.publishedAt) && (
        <Text
          variant="label"
          tone="inherit"
          className="absolute left-5 top-5 rounded-full bg-sky-500 px-3 py-1 text-white drop-shadow-lg"
        >
          NEW
        </Text>
      )}
    </div>
  );
}
