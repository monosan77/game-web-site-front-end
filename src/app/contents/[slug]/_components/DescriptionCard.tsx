import type { ContentDetail } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { TagList } from "@/app/contents/[slug]/_components/TagList";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

export function DescriptionCard({ content }: { content: ContentDetail }) {
  return (
    <DetailCard>
      <Text variant="heading">{CONTENT_TYPE_TEXT[content.type].descriptionHeading}</Text>
      <Text tone="muted" className="leading-relaxed">
        {content.description ?? "説明はまだありません。"}
      </Text>
      {content.tags.length > 0 && <TagList tags={content.tags} />}
    </DetailCard>
  );
}
