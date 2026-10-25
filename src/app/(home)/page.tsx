import { Zap } from "lucide-react";
import { getContents } from "@/services/contents";
import { SparklesPlus } from "@/components/icons/SparklesPlus";
import { ROUTES } from "@/constants/routes";
import { FeaturedGameBanner } from "@/app/(home)/_components/FeaturedGameBanner";
import { GameSection } from "@/app/(home)/_components/GameSection";
import { HeroSection } from "@/app/(home)/_components/HeroSection";
import { NewToolsSection } from "@/app/(home)/_components/NewToolsSection";
import {
  NEW_GAMES_SIZE,
  NEW_TOOLS_SIZE,
  RECOMMENDED_GAMES_SIZE,
} from "@/app/(home)/_constants/home";

export default async function Home() {
  const [recommendedGames, newGames, newTools] = await Promise.all([
    getContents({ type: "GAME", recommend: true, size: RECOMMENDED_GAMES_SIZE }),
    getContents({ type: "GAME", sort: "latest", size: NEW_GAMES_SIZE }),
    getContents({ type: "TOOL", sort: "latest", size: NEW_TOOLS_SIZE }),
  ]);

  const featuredGame = recommendedGames.contents[0];

  return (
    <div className="flex w-full flex-col items-center">
      <HeroSection />

      <div className="flex w-full max-w-[1280px] flex-col gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-10">
        <GameSection
          icon={SparklesPlus}
          title="おすすめゲーム"
          games={recommendedGames.contents}
        />

        {featuredGame && <FeaturedGameBanner game={featuredGame} />}

        <GameSection
          icon={Zap}
          title="新着ゲーム"
          games={newGames.contents}
          moreHref={ROUTES.contents("GAME")}
        />

        <NewToolsSection tools={newTools.contents} />
      </div>
    </div>
  );
}
