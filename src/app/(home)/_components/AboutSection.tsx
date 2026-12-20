import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { SITE_NAME } from "@/constants/site";

const LINK_CLASS = "flex items-center gap-1 text-sm font-medium text-primary hover:underline";

const LINKS = [
  { href: ROUTES.contents("GAME"), label: "ゲーム一覧" },
  { href: ROUTES.contents("TOOL"), label: "ツール一覧" },
  { href: ROUTES.about, label: `${SITE_NAME}について` },
];

// サイトの紹介文。サイト名で探す人と検索エンジンに、何のサイトかを文章で伝える（カードだけでは伝わらないため）
export function AboutSection() {
  return (
    <section className="flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-5 sm:p-8">
      <div className="flex items-center gap-2.5">
        <Info size={20} className="text-primary" />
        <Text variant="heading">{SITE_NAME}とは</Text>
      </div>
      <div className="flex flex-col gap-2 text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
        <p>
          {SITE_NAME}
          は、無料で遊べるブラウザゲームと、すぐに使える便利ツールを集めたサイトです。2048・マインスイーパー・スネークなどのゲームから、文字数カウント・ルーレット・割り勘計算などのツールまで、登録もインストールもなしで、パソコンでもスマホでもすぐに使えます。
        </p>
        <p>アカウントを作ると（無料）、スコアを記録してランキングに挑戦したり、お気に入りを保存したりできます。</p>
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={LINK_CLASS}>
              {link.label}
              <ChevronRight size={14} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
