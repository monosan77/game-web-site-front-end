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
      {/* 下書き（publishedAt が null）でも印は出さない。見るのは作った人だけで、
          詳細は1時間キャッシュされるため、公開したあとも「下書き」と出続けてしまう */}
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
