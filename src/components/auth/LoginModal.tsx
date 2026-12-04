"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { LogoMark } from "@/components/layout/Logo";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { AUTH_ERROR_MESSAGES, AUTH_ERROR_QUERY_NAME } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { useLoginModal } from "@/hooks/useLoginModal";
import type { LoginModalMode } from "@/atoms/loginModal";

const MODE_TEXTS: Record<
  LoginModalMode,
  { title: string; description: string; googleLabel: string; switchPrompt: string; switchLabel: string }
> = {
  login: {
    title: "おかえりなさい",
    description: "PlayHubにログインして、スコアを記録しよう。",
    googleLabel: "Googleでログイン",
    switchPrompt: "アカウントをお持ちでない方は",
    switchLabel: "新規登録",
  },
  register: {
    title: "はじめまして",
    description: "PlayHubに登録して、ランキングに参加しよう。",
    googleLabel: "Googleで登録",
    switchPrompt: "すでにアカウントをお持ちの方は",
    switchLabel: "ログイン",
  },
};

// ログイン/新規登録モーダル（専用ルートなし。docs/screen-transition.md「ログインモーダル」）
export function LoginModal() {
  const router = useRouter();
  const { state, open, close, switchMode } = useLoginModal();
  const texts = MODE_TEXTS[state.mode];

  // Googleログイン失敗時は back-end が ?authError=... を付けて元の画面に戻すため、モーダルを開いてエラーを表示する
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(AUTH_ERROR_QUERY_NAME)) {
      return;
    }
    url.searchParams.delete(AUTH_ERROR_QUERY_NAME);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    open({ initialError: AUTH_ERROR_MESSAGES.oauthFailed });
  }, [open]);

  function handleSuccess() {
    close();
    if (state.redirectTo) {
      router.push(state.redirectTo);
    }
  }

  return (
    <Dialog open={state.open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className="max-w-[520px] px-6 py-10 sm:px-10">
        <div className="flex flex-col items-center gap-8">
          <LogoMark />

          <div className="flex flex-col items-center gap-2 text-center">
            <DialogTitle className="text-2xl font-bold text-foreground">{texts.title}</DialogTitle>
            <DialogDescription className="text-sm leading-5 text-muted-foreground">
              {texts.description}
            </DialogDescription>
          </div>

          <div className="flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-6">
            <GoogleLoginButton label={texts.googleLabel} redirectPath={state.redirectTo} />

            <div className="flex items-center gap-3">
              <hr className="flex-1 border-border" />
              <span className="text-xs leading-4 font-medium text-muted-foreground">または</span>
              <hr className="flex-1 border-border" />
            </div>

            {state.mode === "login" ? (
              <LoginForm initialError={state.initialError} onSuccess={handleSuccess} />
            ) : (
              <RegisterForm onSuccess={handleSuccess} />
            )}

            <p className="text-center text-xs leading-[19.5px] text-muted-foreground">
              {texts.switchPrompt}
              <button
                type="button"
                onClick={() => switchMode(state.mode === "login" ? "register" : "login")}
                className="text-primary hover:underline focus-visible:underline focus-visible:outline-none"
              >
                {texts.switchLabel}
              </button>
            </p>
          </div>

          {/* 登録の途中で読んでも入力が消えないよう、新しいタブで開く */}
          <p className="text-center text-xs leading-[19.5px] text-muted-foreground">
            ご利用にあたっては
            <a href={ROUTES.terms} target="_blank" rel="noopener" className="text-primary hover:underline">
              利用規約
            </a>
            と
            <a href={ROUTES.privacy} target="_blank" rel="noopener" className="text-primary hover:underline">
              プライバシーポリシー
            </a>
            に同意したものとみなされます。
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
