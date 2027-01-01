import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

const SLUG = "outpost-defense";

// 題名「第七採掘基地」の6文字だけの Dela Gothic One（2.7KB）。題名を変えるときは、次の CSS に出る URL から取り直す
// （ライセンスは _fonts/OFL.txt）: https://fonts.googleapis.com/css2?family=Dela+Gothic+One&text=<使う文字>
const titleFont = localFont({
  src: "../_fonts/dela-gothic-one-outpost.woff2",
  weight: "400",
  display: "swap",
});

// ホームのヒーローの「第七採掘基地」の1枚。絵はゲームの画面（1-1 の最後の波）を撮ったもの。
// 狭い幅では絵を上・文字を下に、横に長い画面（スマホの横向き・PC の幅）では文字を左・絵を右に置き、文字の下は背景の色へなじませる。
// 写し（isCopy）では見出しのタグを使わない
export function OutpostHeroSlide({ isCopy = false }: { isCopy?: boolean }) {
  const Title = isCopy ? "p" : "h2";
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#35150b]">
      <Image
        src="/images/home/outpost-hero.jpg"
        alt=""
        width={1950}
        height={1006}
        sizes="(min-width: 1024px) 1230px, (min-width: 640px) 130vw, 200vw"
        // 開いてすぐ見える1枚なので、写しを除いて優先して読み込む
        {...(!isCopy && { loading: "eager", fetchPriority: "high" })}
        className="absolute top-0 left-[-20%] h-auto w-[200%] max-w-none sm:left-[-5%] sm:w-[130%] sm:max-lg:landscape:left-[30%] sm:max-lg:landscape:w-full lg:top-[-38px] lg:left-[370px] lg:w-[1230px]"
      />
      <div className="absolute inset-0 bg-linear-to-t from-[#35150b] from-45% via-[#35150b]/70 via-58% to-transparent to-72% sm:max-lg:landscape:bg-linear-to-r sm:max-lg:landscape:from-35% sm:max-lg:landscape:via-50% sm:max-lg:landscape:to-65% lg:bg-linear-to-r lg:from-[410px] lg:via-[#35150b]/72 lg:via-[547px] lg:to-[660px]" />
      <div className="relative flex h-full flex-col items-start justify-end px-4 pb-6 sm:px-6 sm:max-lg:landscape:justify-start sm:max-lg:landscape:pt-10 lg:justify-center lg:px-14 lg:pb-0">
        <span className="rounded-full border border-[#ffb45e]/45 px-3 py-1 text-[13px] font-bold text-[#ffcf98]">
          ピコプラ・オリジナル
          <span className="max-lg:hidden">　スマホでも遊べる</span>
        </span>
        <Title
          className={cn(
            titleFont.className,
            "mt-3 text-[44px] leading-[1.05] whitespace-nowrap text-[#fff6e8] lg:mt-4.5 lg:text-[62px]",
          )}
        >
          第七採掘基地
        </Title>
        <p className="mt-3 text-[14px] leading-[1.7] text-[#e4d8c6] min-[390px]:text-[15px] lg:mt-4.5 lg:text-[17px]">
          <span className="block">砲台を育てて、機械の大群から基地を守り抜け。</span>
          <span className="block">全20ステージの本格3Dタワーディフェンス。</span>
        </p>
        <div className="mt-5 flex gap-3 lg:mt-6">
          <Link
            href={ROUTES.play(SLUG)}
            className="inline-flex h-[50px] items-center rounded-2xl bg-[#ff7a2e] px-6.5 font-extrabold text-[#1c0d04] transition-colors hover:bg-[#ff9450]"
          >
            出撃する
          </Link>
          <Link
            href={ROUTES.detail(SLUG)}
            className="inline-flex h-[50px] items-center rounded-2xl border border-white/30 px-5.5 font-bold text-[#fff6e8] transition-colors hover:bg-white/10"
          >
            遊び方を見る
          </Link>
        </div>
      </div>
    </div>
  );
}
