import { ApiError } from "@/lib/api-client";
import { AUTH_ERROR_MESSAGES } from "@/constants/auth";

// 認証APIのエラーをフォームに表示するメッセージへ変換する。
// 4xx は back-end の ErrorResponse.message（「メールアドレスまたはパスワードが正しくありません」等）をそのまま使う
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.errorCode) {
    return error.message;
  }
  return AUTH_ERROR_MESSAGES.unexpected;
}
