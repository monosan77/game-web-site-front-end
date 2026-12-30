import type { Metadata } from "next";
import { Zap } from "lucide-react";
import { getContents } from "@/services/contents";
import { JsonLd } from "@/components/common/JsonLd";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/constants/site";
import { pageMetadata } from "@/lib/seo";
import { SparklesPlus } from "@/components/icons/SparklesPlus";
import { ROUTES } from "@/constants/routes";
import { AboutSection } from "@/app/(home)/_components/AboutSection";
import { FeaturedGameBanner } from "@/app/(home)/_components/FeaturedGameBanner";
import { GameSection } from "@/app/(home)/_components/GameSection";
import { HeroSection } from "@/app/(home)/_components/HeroSection";
import { NewToolsSection } from "@/app/(home)/_components/NewToolsSection";
import { NEW_GAMES_SIZE, NEW_TOOLS_SIZE, RECOMMENDED_GAMES_SIZE } from "@/app/(home)/_constants/home";

const HOME_TITLE = `${SITE_NAME}｜無料で遊べるブラウザゲーム・便利ツール`;

// ホームは「| ピコプラ」を付けない
export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: ROUTES.home,
});

// サイト全体の情報（検索結果にサイト名を出すため）
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: "ja",
  // サイト名の別の候補（検索結果でサイト名の代わりに使われることがある）
  alternateName: "pikopla.com",
};

// 運営しているサイトの情報（名前・ロゴ）
const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512.png`,
};

export default async function Home() {
  const [recommendedGames, newGames, newTools] = await Promise.all([
    getContents({ type: "GAME", recommend: true, size: RECOMMENDED_GAMES_SIZE + 1 }),
    getContents({ type: "GAME", sort: "latest", size: NEW_GAMES_SIZE }),
    getContents({ type: "TOOL", sort: "latest", size: NEW_TOOLS_SIZE }),
  ]);

  const [featuredGame, ...listedGames] = recommendedGames.contents;

  return (
    <div className="flex w-full flex-col items-center">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <HeroSection />

      <div className="flex w-full max-w-[1280px] flex-col gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-10">
        <GameSection icon={SparklesPlus} title="おすすめゲーム" games={listedGames} eagerImages />

        {featuredGame && <FeaturedGameBanner game={featuredGame} />}

        <GameSection icon={Zap} title="新着ゲーム" games={newGames.contents} moreHref={ROUTES.contents("GAME")} />

        <NewToolsSection tools={newTools.contents} />

        <AboutSection />
      </div>
    </div>
  );
}
