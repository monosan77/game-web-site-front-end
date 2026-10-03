import Link from "next/link";
import { ChevronRight, House } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { BackButton } from "@/components/common/BackButton";

export type BreadcrumbItem = {
  label: string;
  // 省略した項目は現在のページとして扱う（リンクにしない）
  href?: string;
};

// 戻るボタン + 「ホーム > ... > 現在のページ」のパンくずリスト
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <div className="flex items-center gap-3">
      <BackButton />
      <nav aria-label="パンくずリスト">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <li>
            <Link href={ROUTES.home} className="flex items-center gap-0.5 hover:text-foreground">
              <House size={12} />
              ホーム
            </Link>
          </li>
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-1">
              <ChevronRight size={12} />
              {item.href ? (
                <Link href={item.href} className="hover:text-foreground">
                  {item.label}
                </Link>
              ) : (
                <Text
                  as="span"
                  variant="label"
                  className="font-medium"
                  aria-current="page"
                >
                  {item.label}
                </Text>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
