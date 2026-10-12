// 入力制限（back-end の RegisterRequest のバリデーションに合わせる）
export const NICKNAME_MAX_LENGTH = 50;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 100;

// Googleログイン失敗時に back-end が付与するクエリ（doc-repo/02-architecture/auth.md）
export const AUTH_ERROR_QUERY_NAME = "authError";

export const AUTH_ERROR_MESSAGES = {
  oauthFailed: "Googleログインに失敗しました。もう一度お試しください。",
  unexpected: "エラーが発生しました。時間をおいてもう一度お試しください。",
} as const;
