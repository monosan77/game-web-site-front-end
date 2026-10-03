import Link from "next/link";
import { Gamepad2, LogIn, Search, User, Wrench } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/Logo";
import { ROUTES, SEARCH_ACTION, SEARCH_QUERY_NAME } from "@/constants/routes";

const NAV_LINKS = [
  { href: ROUTES.contents("GAME"), label: "ゲーム", icon: Gamepad2 },
  { href: ROUTES.contents("TOOL"), label: "ツール", icon: Wrench },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 shadow-sm backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-5 px-6">
        <Logo />

        <nav className="flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Icon size={18} strokeWidth={1.25} absoluteStrokeWidth />
              {label}
            </Link>
          ))}
        </nav>

        <form action={SEARCH_ACTION} className="relative min-w-0 max-w-[384px] flex-[384_0_0]">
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

        <div className="flex flex-1 items-center justify-end gap-2">
          <Link
            href={ROUTES.profile}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <User size={18} strokeWidth={1.25} absoluteStrokeWidth />
            プロフィール
          </Link>
          <Button>
            {/* Button は子の svg を size-4 にするため、size- クラスで上書きする */}
            <LogIn size={18} strokeWidth={7 / 6} absoluteStrokeWidth className="size-[18px]" />
            ログイン
          </Button>
        </div>
      </div>
    </header>
  );
}
