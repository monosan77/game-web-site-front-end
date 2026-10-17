import { ApiError } from "@/lib/api-client";

const UNEXPECTED_ERROR_MESSAGE = "エラーが発生しました。時間をおいてもう一度お試しください。";

// APIのエラーをフォームに表示するメッセージへ変換する。
// 4xx は back-end の ErrorResponse.message（「メールアドレスまたはパスワードが正しくありません」等）をそのまま使う
export function getFormErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.errorCode) {
    return error.message;
  }
  return UNEXPECTED_ERROR_MESSAGE;
}
