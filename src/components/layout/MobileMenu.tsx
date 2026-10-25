"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { HeaderAuthActions, MENU_ITEM_CLASS } from "@/components/layout/HeaderAuthActions";
import { LogoMark } from "@/components/layout/Logo";
import { NAV_LINKS } from "@/components/layout/navLinks";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/Sheet";
import { SEARCH_ACTION, SEARCH_QUERY_NAME } from "@/constants/routes";

const ICON_BUTTON_CLASS =
  "flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

// スマホ・タブレット（lg 未満）のヘッダー右側。検索アイコンとメニューボタンだけを出し、ナビ・検索・アカウント操作はメニューにまとめる
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  // 検索アイコンから開いたときは、検索欄にフォーカスする
  const [focusSearch, setFocusSearch] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  function openMenu(withSearch: boolean) {
    setFocusSearch(withSearch);
    setOpen(true);
  }

  const close = () => setOpen(false);

  return (
    <div className="flex flex-1 items-center justify-end gap-1 lg:hidden">
      <button type="button" aria-label="検索" onClick={() => openMenu(true)} className={ICON_BUTTON_CLASS}>
        <Search size={20} />
      </button>
      <button type="button" aria-label="メニューを開く" onClick={() => openMenu(false)} className={ICON_BUTTON_CLASS}>
        <Menu size={22} />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent initialFocus={focusSearch ? searchRef : true}>
          <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
            <SheetTitle>
              <LogoMark />
              <span className="sr-only">メニュー</span>
            </SheetTitle>
          </div>

          <div className="flex flex-col gap-6 px-4 py-5">
            <form action={SEARCH_ACTION} role="search" onSubmit={close} className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                ref={searchRef}
                type="search"
                name={SEARCH_QUERY_NAME}
                placeholder="ゲーム・ツールを検索..."
                aria-label="ゲーム・ツールを検索"
                // iOS で入力欄にフォーカスしたときに画面が拡大されないよう 16px にする
                className="h-11 w-full rounded-full border border-border bg-muted pl-10 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"
              />
            </form>

            <nav aria-label="メインメニュー" className="flex flex-col gap-1">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={close} className={MENU_ITEM_CLASS}>
                  <Icon size={20} strokeWidth={1.25} absoluteStrokeWidth />
                  {label}
                </Link>
              ))}
            </nav>

            <div className="border-t border-border pt-5">
              <HeaderAuthActions variant="menu" onAction={close} />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
