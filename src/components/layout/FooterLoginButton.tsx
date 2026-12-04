"use client";

import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";

// フッターの「ログイン / 新規登録」。ログインはモーダルのため、リンクではなくボタンで開く（ログイン中は出さない）
export function FooterLoginButton({ className }: { className?: string }) {
  const { data: me } = useMe();
  const { open } = useLoginModal();

  if (me) {
    return null;
  }
  return (
    <button type="button" onClick={() => open()} className={className}>
      ログイン / 新規登録
    </button>
  );
}
