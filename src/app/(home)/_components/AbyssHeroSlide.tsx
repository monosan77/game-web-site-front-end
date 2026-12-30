import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { AbyssFieldArt, AbyssScene, AbyssSectionArt } from "@/components/abyss/AbyssArt";
import { dotGothicTitle } from "@/components/abyss/titleFont";

// 文言の階の数は、公開する深さ（今は50階）に合わせる。深い層（51〜100階）を足したら 100階 に直す（src/app/abyss/_constants/entry.ts も）。
// 絵と文言の組。読み込むたびに1つを選び、ヒーローの data-art に入れる（HeroSection の HERO_ART_SCRIPT）。
// data-art がないとき（スクリプトが動く前・動かないとき）は A を出す
export const ABYSS_HERO_ARTS = ["A", "E", "G"] as const;

const VARIANTS = [
  {
    art: "A",
    Art: AbyssScene,
    // 真ん中に主人公がいる絵なので、右へずらして左を暗くし、文字と重ならないようにする
    frame:
      "left-[22%] after:absolute after:inset-0 after:bg-linear-to-r after:from-[#07080d] after:via-[#07080d]/60 after:via-25% after:to-transparent after:to-55%",
    copy: "地下50階のダンジョンへ潜る、ドット絵のアクション。倒れた場所には墓標が残る。",
    visible: "block group-data-[art=E]/hero:hidden group-data-[art=G]/hero:hidden",
  },
  {
    art: "E",
    Art: AbyssSectionArt,
    frame: "",
    copy: "地上の拠点から、地下50階の底へ。深く潜るほど宝は良くなり、帰り道は遠くなる。",
    visible: "hidden group-data-[art=E]/hero:block",
  },
  {
    art: "G",
    Art: AbyssFieldArt,
    frame: "",
    copy: "先に倒れた誰かの墓標が、暗い道を照らす。あなたが倒れた跡も、次の誰かの明かりになる。",
    visible: "hidden group-data-[art=G]/hero:block",
  },
] as const;

// ホームのヒーローの「深淵の墓標」の1枚（PC の幅でだけ出す）。数字（墓標の数など）は出さない。
// 見出しがページに何度も出ないよう、絵ごとに変わるのは絵・文言・ボタンの色だけにして、写し（isCopy）では見出しのタグを使わない
export function AbyssHeroSlide({ isCopy = false }: { isCopy?: boolean }) {
  const Title = isCopy ? "p" : "h2";
  return (
    <div className="absolute inset-0 bg-[#07080d]">
      {VARIANTS.map(({ art, Art, frame, visible }) => (
        <div key={art} className={cn("absolute inset-0", visible)}>
          <div className={cn("absolute inset-0", frame)}>
            <Art />
          </div>
        </div>
      ))}
      <div className="relative flex h-full flex-col items-start justify-center px-14">
        <span className="rounded-full border border-[#ffd9a8]/35 px-3 py-1 text-[13px] font-bold text-[#ffd9a8]">
          ピコプラ・オリジナル　PC 推奨
        </span>
        <Title className={cn(dotGothicTitle.className, "mt-4 text-[64px] leading-[1.05] text-[#f5efe4]")}>
          深淵の墓標
        </Title>
        {VARIANTS.map(({ art, copy, visible }) => (
          <p key={art} className={cn("mt-4 max-w-[420px] text-[17px] leading-[1.7] text-[#b8c0d0]", visible)}>
            {copy}
          </p>
        ))}
        <div className="mt-6 flex gap-3">
          <Link
            href={ROUTES.abyssPlay}
            className="inline-flex h-[50px] items-center rounded-2xl bg-[#ffb35c] px-6.5 font-extrabold text-[#120d06] transition-colors group-data-[art=G]/hero:bg-[#8ec5ff] hover:bg-[#ffc27a] group-data-[art=G]/hero:hover:bg-[#a9d3ff]"
          >
            潜る
          </Link>
          <Link
            href={ROUTES.abyss}
            className="inline-flex h-[50px] items-center rounded-2xl border border-white/25 px-5.5 font-bold text-[#e2e8f0] transition-colors hover:bg-white/10"
          >
            遊び方を見る
          </Link>
        </div>
      </div>
    </div>
  );
}
