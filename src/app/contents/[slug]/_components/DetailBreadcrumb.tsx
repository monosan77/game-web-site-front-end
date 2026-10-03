import Link from "next/link";
import { ChevronRight, House } from "lucide-react";
import type { ContentType } from "@/types/content";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { BackButton } from "@/app/contents/[slug]/_components/BackButton";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

type DetailBreadcrumbProps = {
  type: ContentType;
  title: string;
};

export function DetailBreadcrumb({ type, title }: DetailBreadcrumbProps) {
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
          <li className="flex items-center gap-1">
            <ChevronRight size={12} />
            <Link href={ROUTES.contents(type)} className="hover:text-foreground">
              {CONTENT_TYPE_TEXT[type].listLabel}
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <ChevronRight size={12} />
            <Text
              as="span"
              variant="label"
              className="font-medium"
              aria-current="page"
            >
              {title}
            </Text>
          </li>
        </ol>
      </nav>
    </div>
  );
}
