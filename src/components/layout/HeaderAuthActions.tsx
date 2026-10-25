"use client";

import Link from "next/link";
import { Heart, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";
import { cn } from "@/lib/utils";

const NAV_ITEM_CLASS =
  "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

// スマホのメニュー内では縦に並べ、押しやすいよう行全体を押せるようにする
export const MENU_ITEM_CLASS =
  "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-bold text-foreground transition-colors hover:bg-muted";

type HeaderAuthActionsProps = {
  // bar: PC のヘッダー（横並び） / menu: スマホのメニュー（縦並び）
  variant?: "bar" | "menu";
  // リンクやボタンを押したときに呼ぶ（スマホのメニューを閉じる）
  onAction?: () => void;
};

// ログイン状態に依存するヘッダー右側（未ログイン時はログインモーダルを開く）
export function HeaderAuthActions({ variant = "bar", onAction }: HeaderAuthActionsProps) {
  const { data: me, isPending } = useMe();
  const { open } = useLoginModal();
  const loggedIn = Boolean(me);
  const isMenu = variant === "menu";
  const itemClass = isMenu ? MENU_ITEM_CLASS : NAV_ITEM_CLASS;
  const iconSize = isMenu ? 20 : 18;

  function openLogin(redirectTo?: string) {
    onAction?.();
    open(redirectTo ? { redirectTo } : undefined);
  }

  const favoritesContent = (
    <>
      <Heart size={iconSize} strokeWidth={1.25} absoluteStrokeWidth />
      お気に入り
    </>
  );
  const profileContent = (
    <>
      <User size={iconSize} strokeWidth={1.25} absoluteStrokeWidth />
      プロフィール
    </>
  );
  console.log(loggedIn, "me");
  return (
    <div
      className={cn(
        isMenu ? "flex flex-col gap-1" : "flex flex-1 items-center justify-end gap-2",
      )}
    >
      {loggedIn ? (
        <Link href={ROUTES.favorites} onClick={onAction} className={itemClass}>
          {favoritesContent}
        </Link>
      ) : (
        // 未ログインでお気に入りを開こうとした場合はログイン後にお気に入りへ遷移する
        <button
          type="button"
          onClick={() => openLogin(ROUTES.favorites)}
          className={itemClass}
        >
          {favoritesContent}
        </button>
      )}
      {loggedIn ? (
        <Link href={ROUTES.profile} onClick={onAction} className={itemClass}>
          {profileContent}
        </Link>
      ) : (
        // 未ログインでプロフィールを開こうとした場合はログイン後にプロフィールへ遷移する
        <button
          type="button"
          onClick={() => openLogin(ROUTES.profile)}
          className={itemClass}
        >
          {profileContent}
        </button>
      )}
      {!loggedIn && !isPending && (
        // ログイン状態の取得中はレイアウトがずれないよう場所だけ確保する
        <Button
          size={isMenu ? "lg" : "default"}
          onClick={() => openLogin()}
          className={cn(isMenu && "mt-3 h-12 w-full font-bold")}
        >
          {/* Button は子の svg を size-4 にするため、size- クラスで上書きする */}
          <LogIn
            size={18}
            strokeWidth={7 / 6}
            absoluteStrokeWidth
            className="size-[18px]"
          />
          ログイン
        </Button>
      )}
    </div>
  );
}
