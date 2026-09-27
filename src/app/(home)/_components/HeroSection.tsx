import Image from "next/image";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section
      className="flex w-full flex-col items-center"
      style={{
        backgroundImage:
          "linear-gradient(158deg, rgb(15, 23, 43) 0%, rgb(22, 36, 86) 50%, rgb(30, 26, 77) 100%)",
      }}
    >
      <div className="w-full max-w-[1280px] px-6 py-16 sm:py-28">
        <div className="flex max-w-[672px] flex-col items-start">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
            <Image
              src="/images/home/icon-sparkle.svg"
              alt=""
              width={12}
              height={12}
            />
            <p className="text-xs font-medium text-[#8ec5ff]">
              新しいゲームを毎週追加中
            </p>
          </div>

          <h1 className="pt-4 text-4xl font-bold tracking-[-1px] sm:text-[60px] sm:leading-[75px] sm:tracking-[-1.5px]">
            <span className="block text-white">遊んで、学んで、</span>
            <span className="block bg-gradient-to-r from-[#51a2ff] to-[#a3b3ff] bg-clip-text text-transparent">
              ランキングに挑め。
            </span>
          </h1>

          <div className="pt-6 text-lg leading-[29px] text-[#90a1b9]">
            <p>ブラウザだけで遊べるパズルゲームと便利なツールを収録。</p>
            <p>アカウントを作ってスコアを記録、世界に挑戦しよう。</p>
          </div>

          <form
            action="/games"
            className="flex w-full max-w-[512px] flex-col gap-3 pt-10 sm:flex-row"
          >
            <div className="relative min-w-0 flex-1">
              <Image
                src="/images/home/icon-search-hero.svg"
                alt=""
                width={16}
                height={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
              />
              <input
                type="search"
                name="q"
                placeholder="ゲームやツールを検索..."
                className="h-[50px] w-full rounded-2xl border border-white/10 bg-white/10 pl-11 pr-4 text-sm text-white placeholder:text-[#62748e] focus-visible:border-white/40 focus-visible:outline-none"
              />
            </div>
            <Button type="submit" className="h-[50px] shrink-0 rounded-2xl px-6">
              検索
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
