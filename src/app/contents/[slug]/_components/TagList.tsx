import type { Tag } from "@/types/content";
import { Text } from "@/components/ui/Text";

export function TagList({ tags }: { tags: Tag[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag.id}>
          <Text
            variant="label"
            tone="muted"
            className="inline-flex rounded-full border border-border bg-secondary px-3 py-1.5 font-medium"
          >
            #{tag.name}
          </Text>
        </li>
      ))}
    </ul>
  );
}
