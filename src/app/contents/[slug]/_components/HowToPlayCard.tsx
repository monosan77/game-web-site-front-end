import type { ContentType } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

// 遊び方（ツールは使い方）・操作方法。改行はそのまま表示する
export function HowToPlayCard({ type, howToPlay }: { type: ContentType; howToPlay: string }) {
  return (
    <DetailCard>
      <Text variant="heading">{CONTENT_TYPE_TEXT[type].howToHeading}</Text>
      <Text tone="muted" className="leading-relaxed whitespace-pre-line">
        {howToPlay}
      </Text>
    </DetailCard>
  );
}
