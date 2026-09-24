import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

const FOOTER_COLUMNS = [
  {
    heading: "コンテンツ",
    links: [
      { href: "/games", label: "ゲーム一覧" },
      { href: "/tools", label: "ツール一覧" },
      { href: "/favorites", label: "お気に入り" },
    ],
  },
  {
    heading: "アカウント",
    links: [
      { href: "/profile", label: "プロフィール" },
      { href: "/login", label: "ログイン / 新規登録" },
    ],
  },
  {
    heading: "サポート",
    links: [
      { href: "/contact", label: "お問い合わせ" },
      { href: "/privacy", label: "プライバシーポリシー" },
      { href: "/terms", label: "利用規約" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-border bg-card">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="pt-4 text-sm text-muted-foreground">
              パズル・ゲーム・便利ツールをひとつに。
              <br />
              ブラウザだけで、いつでも無料で。
            </p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading}>
              <h4 className="text-sm font-bold text-foreground">{column.heading}</h4>
              <ul className="flex flex-col gap-2.5 pt-4">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 border-t border-border pt-6 sm:flex-row sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © 2024 PlayHub. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">随時コンテンツ更新中 🎮</p>
        </div>
      </div>
    </footer>
  );
}
