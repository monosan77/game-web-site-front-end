import type { ContentType } from "@/types/content";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ROUTES } from "@/constants/routes";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

type DetailBreadcrumbProps = {
  type: ContentType;
  title: string;
};

export function DetailBreadcrumb({ type, title }: DetailBreadcrumbProps) {
  return (
    <Breadcrumb
      items={[
        { label: CONTENT_TYPE_TEXT[type].listLabel, href: ROUTES.contents(type) },
        { label: title },
      ]}
    />
  );
}
