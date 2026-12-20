import type { FaqItem } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";

// よくある質問。検索エンジンにも読めるよう、折りたたまずにすべて表示する（構造化データの FAQPage と同じ内容）
export function FaqCard({ faq }: { faq: FaqItem[] }) {
  return (
    <DetailCard>
      <Text variant="heading">よくある質問</Text>
      <dl className="flex flex-col">
        {faq.map((item) => (
          <div key={item.question} className="flex flex-col gap-1.5 border-t border-border py-4 last:pb-0">
            <dt className="flex gap-2 font-bold text-foreground">
              <span aria-hidden className="text-primary">
                Q.
              </span>
              {item.question}
            </dt>
            <dd className="flex gap-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              <span aria-hidden className="font-bold text-muted-foreground">
                A.
              </span>
              <span>{item.answer}</span>
            </dd>
          </div>
        ))}
      </dl>
    </DetailCard>
  );
}
