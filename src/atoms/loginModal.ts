import { atom } from "jotai";

export type LoginModalMode = "login" | "register";

export type LoginModalState = {
  open: boolean;
  mode: LoginModalMode;
  // ログイン成功後に遷移する画面（ヘッダー「プロフィール」から開いた場合など）。未指定なら同じ画面のまま
  redirectTo?: string;
  // モーダルを開いた時点で表示するエラー（Googleログイン失敗時など）
  initialError?: string;
};

export const loginModalAtom = atom<LoginModalState>({ open: false, mode: "login" });
