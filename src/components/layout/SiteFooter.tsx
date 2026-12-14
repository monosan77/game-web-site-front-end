import Link from "next/link";
import { FooterLoginButton } from "@/components/layout/FooterLoginButton";
import { Logo } from "@/components/layout/Logo";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";

const LINK_CLASS = "text-sm text-muted-foreground hover:text-foreground";

const FOOTER_COLUMNS = [
  {
    heading: "コンテンツ",
    links: [
      { href: ROUTES.contents("GAME"), label: "ゲーム一覧" },
      { href: ROUTES.contents("TOOL"), label: "ツール一覧" },
      { href: ROUTES.favorites, label: "お気に入り" },
    ],
  },
  {
    heading: "アカウント",
    links: [{ href: ROUTES.profile, label: "プロフィール" }],
    // ログインはモーダルのため、リンクではなくボタンで開く
    extra: <FooterLoginButton className={LINK_CLASS} />,
  },
  {
    heading: "サポート",
    links: [
      { href: ROUTES.about, label: "ピコプラについて" },
      { href: ROUTES.contact, label: "お問い合わせ" },
      { href: ROUTES.privacy, label: "プライバシーポリシー" },
      { href: ROUTES.terms, label: "利用規約" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-border bg-card">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <Text tone="muted" className="pt-4">
              パズル・ゲーム・便利ツールをひとつに。
              <br />
              ブラウザだけで、いつでも無料で。
            </Text>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading}>
              <Text as="h4" className="font-bold">
                {column.heading}
              </Text>
              <ul className="flex flex-col gap-2.5 pt-4">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={LINK_CLASS}>
                      {link.label}
                    </Link>
                  </li>
                ))}
                {"extra" in column && <li>{column.extra}</li>}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 border-t border-border pt-6 sm:flex-row sm:justify-between">
          <Text as="p" variant="label" tone="muted" className="font-normal">
            © 2026 ピコプラ. All rights reserved.
          </Text>
          <Text as="p" variant="label" tone="muted" className="font-normal">
            随時コンテンツ更新中 🎮
          </Text>
        </div>
      </div>
    </footer>
  );
}
