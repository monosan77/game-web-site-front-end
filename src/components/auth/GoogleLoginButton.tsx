"use client";

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { getGoogleLoginUrl } from "@/services/auth";

type GoogleLoginButtonProps = {
  label: string;
  // ログイン完了後に戻る画面のパス。未指定なら現在の画面
  redirectPath?: string;
};

export function GoogleLoginButton({ label, redirectPath }: GoogleLoginButtonProps) {
  function handleClick() {
    const path = redirectPath ?? `${window.location.pathname}${window.location.search}`;
    // OAuth2 はリダイレクトで行うため fetch ではなく画面遷移で開始する
    window.location.assign(getGoogleLoginUrl(path));
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      className="h-[50px] w-full gap-3 border-border bg-card px-4 text-foreground shadow-[0_1px_1.5px_rgba(0,0,0,0.1),0_1px_1px_rgba(0,0,0,0.1)] hover:bg-muted"
    >
      <Image src="/images/auth/google.svg" alt="" width={20} height={20} unoptimized />
      {label}
    </Button>
  );
}
