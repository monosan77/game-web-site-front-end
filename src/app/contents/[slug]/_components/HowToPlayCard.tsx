import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";

// 遊び方・操作方法。改行はそのまま表示する
export function HowToPlayCard({ howToPlay }: { howToPlay: string }) {
  return (
    <DetailCard>
      <Text variant="heading">遊び方</Text>
      <Text tone="muted" className="leading-relaxed whitespace-pre-line">
        {howToPlay}
      </Text>
    </DetailCard>
  );
}
