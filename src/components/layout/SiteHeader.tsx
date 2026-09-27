import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/Logo";

const NAV_LINKS = [
  { href: "/games", label: "ゲーム", icon: "/images/home/icon-nav-games.svg" },
  { href: "/tools", label: "ツール", icon: "/images/home/icon-nav-tools.svg" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 shadow-sm backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-5 px-6">
        <Logo />

        <nav className="flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Image src={link.icon} alt="" width={18} height={18} />
              {link.label}
            </Link>
          ))}
        </nav>

        <form action="/games" className="relative min-w-0 max-w-[384px] flex-[384_0_0]">
          <Image
            src="/images/home/icon-search.svg"
            alt=""
            width={14}
            height={14}
            className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            name="q"
            placeholder="ゲーム・ツールを検索..."
            className="h-[38px] w-full rounded-full border border-border bg-muted pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"
          />
        </form>

        <div className="flex flex-1 items-center justify-end gap-2">
          <Link
            href="/profile"
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Image
              src="/images/home/icon-nav-profile.svg"
              alt=""
              width={18}
              height={18}
            />
            プロフィール
          </Link>
          <Button className="rounded-2xl px-6 py-2">
            <Image src="/images/home/icon-user.svg" alt="" width={18} height={18} />
            ログイン
          </Button>
        </div>
      </div>
    </header>
  );
}
