import { ROUTES } from "@/constants/routes";
import { SITE_NAME, SITE_URL } from "@/constants/site";
import type { ContentDetail } from "@/types/content";
import { CONTENT_TYPE_TEXT } from "@/app/contents/[slug]/_constants/detail";

// 詳細画面の構造化データ（JSON-LD）。https://schema.org の語彙で、検索エンジンにゲーム・ツールの情報とパンくずを伝える

const url = (path: string) => `${SITE_URL}${path}`;

export function contentJsonLd(content: ContentDetail): Record<string, unknown> {
  const isGame = content.type === "GAME";
  return {
    "@context": "https://schema.org",
    "@type": isGame ? "VideoGame" : "WebApplication",
    name: content.title,
    description: content.description ?? undefined,
    url: url(ROUTES.detail(content.slug)),
    image: content.thumbnailUrl ? url(content.thumbnailUrl) : undefined,
    inLanguage: "ja",
    keywords: content.tags.map((tag) => tag.name).join(",") || undefined,
    // 無料で使える
    offers: { "@type": "Offer", price: 0, priceCurrency: "JPY" },
    isAccessibleForFree: true,
    operatingSystem: "Any",
    browserRequirements: "モダンブラウザ（PC・スマートフォン）",
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    applicationCategory: isGame ? "GameApplication" : "UtilitiesApplication",
    ...(isGame ? { genre: content.category.name, gamePlatform: "Web browser" } : {}),
  };
}

// ホーム > ゲーム一覧（ツール一覧）> タイトル。画面のパンくず（DetailBreadcrumb）と同じ並び
export function breadcrumbJsonLd(content: ContentDetail): Record<string, unknown> {
  const items = [
    { name: "ホーム", path: ROUTES.home },
    { name: CONTENT_TYPE_TEXT[content.type].listLabel, path: ROUTES.contents(content.type) },
    { name: content.title, path: ROUTES.detail(content.slug) },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: url(item.path),
    })),
  };
}

// よくある質問。画面の「よくある質問」（FaqCard）と同じ内容にする（画面にない質問を構造化データだけに書かない）
export function faqJsonLd(content: ContentDetail): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
