import type { Tag } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { TagList } from "@/app/contents/[slug]/_components/TagList";

export function TagsCard({ tags }: { tags: Tag[] }) {
  return (
    <DetailCard>
      <Text as="h2" className="font-bold">
        タグ
      </Text>
      <TagList tags={tags} />
    </DetailCard>
  );
}
