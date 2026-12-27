import { ROUTES } from "@/constants/routes";
import { SITE_URL } from "@/constants/site";

// パンくずの構造化データ。items は「ホーム」のあとの項目（画面のパンくずと同じ並びにする）
export function breadcrumbListJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "ホーム", path: ROUTES.home }, ...items].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
