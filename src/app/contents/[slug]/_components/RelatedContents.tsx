import type { ContentSummary, ContentType } from "@/types/content";
import { ContentCard } from "@/components/common/ContentCard";
import { ToolCard } from "@/components/common/ToolCard";
import { Text } from "@/components/ui/Text";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

type RelatedContentsProps = {
  type: ContentType;
  contents: ContentSummary[];
};

export function RelatedContents({ type, contents }: RelatedContentsProps) {
  return (
    <section className="flex flex-col gap-4">
      <Text variant="heading" className="text-lg">
        {CONTENT_TYPE_TEXT[type].relatedHeading}
      </Text>
      {type === "GAME" ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {contents.map((content) => (
            <ContentCard key={content.id} content={content} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {contents.map((content) => (
            <ToolCard key={content.id} tool={content} />
          ))}
        </div>
      )}
    </section>
  );
}
