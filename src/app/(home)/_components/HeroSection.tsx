import { Search } from "lucide-react";
import { SparklesPlus } from "@/components/icons/SparklesPlus";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { SEARCH_ACTION, SEARCH_QUERY_NAME } from "@/constants/routes";
import { ABYSS_HERO_ARTS, AbyssHeroSlide } from "@/app/(home)/_components/AbyssHeroSlide";
import { HeroCarousel, type HeroSlide } from "@/app/(home)/_components/HeroCarousel";
import { OutpostHeroSlide } from "@/app/(home)/_components/OutpostHeroSlide";

// 深淵の墓標の絵を、表示の前に1つ選ぶ。ホームはキャッシュされるため、サーバーで選ぶと全員に同じ絵が出る。
// 読み込んだあとに選ぶと一瞬別の絵が見えるため、HTML のすぐ後ろで動かす（ページ内の移動では HeroCarousel が選ぶ）
const HERO_ART_SCRIPT = `(function(){var a=${JSON.stringify(ABYSS_HERO_ARTS)};var s=document.currentScript;var el=s&&s.previousElementSibling;if(el&&!el.dataset.art)el.dataset.art=a[Math.floor(Math.random()*a.length)];})();`;

const SLIDES: HeroSlide[] = [
  { name: "第七採掘基地", content: <OutpostHeroSlide />, copyContent: <OutpostHeroSlide isCopy /> },
  { name: "深淵の墓標", content: <AbyssHeroSlide />, copyContent: <AbyssHeroSlide isCopy />, desktopOnly: true },
  {
    name: "ピコプラ",
    content: <SiteHeroContent />,
    copyContent: <SiteHeroContent isCopy />,
    className: "bg-[linear-gradient(158deg,rgb(15,23,43)_0%,rgb(22,36,86)_50%,rgb(30,26,77)_100%)]",
  },
];

// ホームのヒーロー。PC の幅では3枚を切り替える。それより狭い幅では、PC 推奨の深淵の墓標を除いた2枚を出す
export function HeroSection() {
  return (
    <>
      <HeroCarousel slides={SLIDES} arts={ABYSS_HERO_ARTS} />
      <script dangerouslySetInnerHTML={{ __html: HERO_ART_SCRIPT }} />
    </>
  );
}

// サイトの紹介と検索（今までのヒーローの中身）
function SiteHeroContent({ isCopy = false }: { isCopy?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-16 sm:px-6 sm:py-28 lg:flex lg:h-full lg:items-center lg:px-14 lg:py-0">
      <div className="flex max-w-[672px] flex-col items-start">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
          <SparklesPlus size={12} className="text-[#8ec5ff]" />
          <Text as="p" variant="label" tone="inherit" className="font-medium text-[#8ec5ff]">
            新しいゲームを毎週追加中
          </Text>
        </div>

        <Text
          as={isCopy ? "p" : "h1"}
          variant="display"
          tone="inherit"
          className="pt-4 tracking-[-1px] sm:leading-[75px] sm:tracking-[-1.5px]"
        >
          <span className="block text-white">遊んで、学んで、</span>
          <span className="block bg-gradient-to-r from-[#51a2ff] to-[#a3b3ff] bg-clip-text text-transparent">
            ランキングに挑め。
          </span>
        </Text>

        <Text
          as="div"
          tone="inherit"
          className="pt-6 text-base leading-relaxed text-[#90a1b9] sm:text-lg sm:leading-[29px]"
        >
          <p>ブラウザだけで遊べるパズルゲームと便利なツールを収録。</p>
          <p>アカウントを作ってスコアを記録、世界に挑戦しよう。</p>
        </Text>

        <form action={SEARCH_ACTION} className="flex w-full max-w-[512px] flex-col gap-3 pt-10 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#90a1b9]" />
            <input
              type="search"
              name={SEARCH_QUERY_NAME}
              placeholder="ゲームやツールを検索..."
              className="h-[50px] w-full rounded-2xl border border-white/10 bg-white/10 pl-11 pr-4 text-sm text-white placeholder:text-[#a3b1c6] focus-visible:border-white/40 focus-visible:outline-none"
            />
          </div>
          <Button type="submit" className="h-[50px]">
            検索
          </Button>
        </form>
      </div>
    </div>
  );
}
