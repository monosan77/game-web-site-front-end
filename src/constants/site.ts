// サイト全体の情報（SEO・共有用の画像・サイトマップで使う）

export const SITE_NAME = "PlayHub";

// 本番の URL。正規 URL（canonical）・サイトマップ・共有用の画像の絶対 URL に使う
export const SITE_URL = "https://playhub-jp.com";

export const SITE_DESCRIPTION =
  "2048・スネーク・マインスイーパーなどのパズルゲームと、ルーレット・割り勘計算などの便利ツールを、登録なし・無料でブラウザからすぐに使えるサイト。";

// 検索エンジンへの登録を許可するか。一般公開するときに true にする（robots.ts と、全ページの noindex が切り替わる）。
// doc-repo/02-architecture/system-architecture.md「非公開の仕組み」
export const SITE_INDEXABLE = false;

// 共有用の画像の既定（src/app/opengraph-image.tsx で作る）
export const DEFAULT_OG_IMAGE = "/opengraph-image";
