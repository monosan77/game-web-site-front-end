import { ABYSS_SEO_DESCRIPTION, ABYSS_TITLE } from "@/app/abyss/_constants/entry";
import { ROUTES } from "@/constants/routes";
import { SITE_NAME, SITE_URL } from "@/constants/site";
import { breadcrumbListJsonLd } from "@/lib/structuredData";

// 入口のページの構造化データ（JSON-LD）。ほかのゲームの詳細画面（contents/[slug]/_utils/structuredData.ts）と同じ項目
export const ABYSS_JSON_LD: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: ABYSS_TITLE,
  description: ABYSS_SEO_DESCRIPTION,
  url: `${SITE_URL}${ROUTES.abyss}`,
  inLanguage: "ja",
  genre: ["アクションRPG", "ダンジョン探索"],
  gamePlatform: "Web browser",
  operatingSystem: "Any",
  browserRequirements: "モダンブラウザ（PC）",
  applicationCategory: "GameApplication",
  offers: { "@type": "Offer", price: 0, priceCurrency: "JPY" },
  isAccessibleForFree: true,
  publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
};

// 画面のパンくずと同じ並び
export const ABYSS_BREADCRUMB_JSON_LD = breadcrumbListJsonLd([
  { name: "ゲーム", path: ROUTES.contents("GAME") },
  { name: ABYSS_TITLE, path: ROUTES.abyss },
]);
