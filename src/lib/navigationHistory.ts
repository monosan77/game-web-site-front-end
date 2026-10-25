// このタブで表示した画面の数（ページの読み込み直後の画面を含む）。
// 「戻る」でサイト内の直前の画面に戻れるか（router.back() してよいか）の判定に使う
let visitedCount = 0;
let lastPathname: string | null = null;

export function recordVisit(pathname: string) {
  // 開発時の StrictMode で effect が2回実行されても数えすぎないよう、同じパスの連続は数えない
  if (pathname === lastPathname) {
    return;
  }
  lastPathname = pathname;
  visitedCount++;
}

// サイト内の画面遷移で今の画面に来たか（URL 直接入力・リロード・外部サイトからの遷移でないか）
export function hasInAppHistory(): boolean {
  return visitedCount > 1;
}
