"use client";

import Link from "next/link";
import { Heart, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";

const NAV_ITEM_CLASS =
  "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

// ログイン状態に依存するヘッダー右側（未ログイン時はログインモーダルを開く）
export function HeaderAuthActions() {
  const { data: me, isPending } = useMe();
  const { open } = useLoginModal();
  const loggedIn = Boolean(me);

  const favoritesContent = (
    <>
      <Heart size={18} strokeWidth={1.25} absoluteStrokeWidth />
      お気に入り
    </>
  );
  const profileContent = (
    <>
      <User size={18} strokeWidth={1.25} absoluteStrokeWidth />
      プロフィール
    </>
  );
  console.log(loggedIn, "me");
  return (
    <div className="flex flex-1 items-center justify-end gap-2">
      {loggedIn ? (
        <Link href={ROUTES.favorites} className={NAV_ITEM_CLASS}>
          {favoritesContent}
        </Link>
      ) : (
        // 未ログインでお気に入りを開こうとした場合はログイン後にお気に入りへ遷移する
        <button
          type="button"
          onClick={() => open({ redirectTo: ROUTES.favorites })}
          className={NAV_ITEM_CLASS}
        >
          {favoritesContent}
        </button>
      )}
      {loggedIn ? (
        <Link href={ROUTES.profile} className={NAV_ITEM_CLASS}>
          {profileContent}
        </Link>
      ) : (
        // 未ログインでプロフィールを開こうとした場合はログイン後にプロフィールへ遷移する
        <button
          type="button"
          onClick={() => open({ redirectTo: ROUTES.profile })}
          className={NAV_ITEM_CLASS}
        >
          {profileContent}
        </button>
      )}
      {!loggedIn && !isPending && (
        // ログイン状態の取得中はレイアウトがずれないよう場所だけ確保する
        <Button onClick={() => open()}>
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
