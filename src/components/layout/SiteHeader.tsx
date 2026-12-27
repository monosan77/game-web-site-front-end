import Link from "next/link";
import { Search } from "lucide-react";
import { HeaderAuthActions } from "@/components/layout/HeaderAuthActions";
import { Logo } from "@/components/layout/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { NAV_LINKS } from "@/components/layout/navLinks";
import { SEARCH_ACTION, SEARCH_QUERY_NAME } from "@/constants/routes";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 shadow-sm backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-5 px-4 sm:px-6">
        <Logo />

        {/* lg 以上はナビ・検索・アカウント操作を横に並べ、lg 未満は MobileMenu にまとめる（md では横幅が足りず検索欄が潰れるため）。
            lg 以上で幅が足りないときは、検索欄だけを縮める（ナビとアカウント操作の文字は折り返さない） */}
        <nav className="hidden shrink-0 items-center gap-1 lg:flex">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground xl:px-4"
            >
              <Icon size={18} strokeWidth={1.25} absoluteStrokeWidth />
              {label}
            </Link>
          ))}
        </nav>

        <form action={SEARCH_ACTION} className="relative hidden min-w-0 max-w-[384px] flex-1 lg:block">
          <Search
            size={14}
            className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            name={SEARCH_QUERY_NAME}
            placeholder="ゲーム・ツールを検索..."
            className="h-[38px] w-full rounded-full border border-border bg-muted pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"
          />
        </form>

        <div className="ml-auto hidden shrink-0 lg:flex">
          <HeaderAuthActions />
        </div>

        <MobileMenu />
      </div>
    </header>
  );
}
