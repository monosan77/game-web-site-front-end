import { GAMES } from "@/app/(home)/_constants/games";
import { FeaturedGameBanner } from "@/app/(home)/_components/FeaturedGameBanner";
import { GameSection } from "@/app/(home)/_components/GameSection";
import { HeroSection } from "@/app/(home)/_components/HeroSection";
import { NewToolsSection } from "@/app/(home)/_components/NewToolsSection";

export default function Home() {
  return (
    <div className="flex w-full flex-col items-center">
      <HeroSection />

      <div className="flex w-full max-w-[1280px] flex-col gap-10 px-6 py-10">
        <GameSection
          icon="/images/home/icon-section-recommend.svg"
          title="おすすめゲーム"
          games={GAMES}
        />

        <FeaturedGameBanner />

        <GameSection
          icon="/images/home/icon-section-new-games.svg"
          title="新着ゲーム"
          games={GAMES}
          moreHref="/games"
        />

        <NewToolsSection />
      </div>
    </div>
  );
}
