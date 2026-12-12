import { ABYSS_DESCRIPTION, ABYSS_TITLE } from "@/app/abyss/_constants/entry";
import { AbyssScene } from "@/app/abyss/_components/AbyssScene";
import { PlayAction } from "@/app/abyss/_components/PlayAction";

// 入口のページの一番上（名前・説明・「潜る」・今週の深淵の期間・絵）
export function EntryHero({ week }: { week: string }) {
  return (
    <section className="flex justify-center bg-[#07080d]">
      <div className="grid w-full max-w-[1280px] grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:py-14">
        <div className="flex min-w-0 flex-col items-start">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-[#ffd9a8]/35 px-3 py-1 text-[13px] font-bold text-[#ffd9a8]">
              ピコプラ・オリジナル
            </span>
            <span className="rounded-full border border-white/20 px-3 py-1 text-[13px] text-[#cbd5e1]">
              PC 推奨・キーボードで遊ぶ
            </span>
          </div>
          <h1 className="mt-4 font-[family-name:var(--font-dotgothic)] text-[44px] leading-[1.05] text-[#f5efe4] sm:text-[64px]">
            {ABYSS_TITLE}
          </h1>
          <p className="mt-4 max-w-[500px] text-base leading-[1.8] text-[#b8c0d0] sm:text-[17px]">
            {ABYSS_DESCRIPTION}
          </p>
          <PlayAction note="無料・1回の潜りは15〜25分ほど" className="mt-7 w-full" />
          <p className="mt-5 text-sm text-[#8ec5ff]">今週の深淵　{week}（月曜 0時に地図が変わる）</p>
        </div>

        {/* スマホでは絵を先に出す */}
        <div className="order-first min-w-0 rounded-[18px] border border-[#262b3d] bg-[#161925] p-2.5 lg:order-none">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-[#07080d]">
            <AbyssScene />
          </div>
        </div>
      </div>
    </section>
  );
}
