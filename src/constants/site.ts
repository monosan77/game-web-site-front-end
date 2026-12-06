// サイト全体の情報（SEO・共有用の画像・サイトマップで使う）

export const SITE_NAME = "PlayHub";

// 本番の URL。正規 URL（canonical）・サイトマップ・共有用の画像の絶対 URL に使う
export const SITE_URL = "https://playhub-jp.com";

export const SITE_DESCRIPTION =
  "2048・スネーク・マインスイーパーなどのパズルゲームと、ルーレット・割り勘計算などの便利ツールを、登録なし・無料でブラウザからすぐに使えるサイト。";

// 検索エンジンへの登録を許可するか（robots.ts と、全ページの noindex が切り替わる）。
// 2026-12-06 の一般公開で true にした。doc-repo/02-architecture/system-architecture.md「非公開の仕組み」
export const SITE_INDEXABLE = true;

// Google アナリティクス 4 の測定 ID（ページに書き込まれ誰でも見られる値で、秘密ではない）。
// 本番のドメイン（SITE_URL）で開いたときだけ計測する（lib/analytics.ts）
export const GA_MEASUREMENT_ID = "G-ZHWZPFG4NQ";

// お問い合わせフォーム（Google フォーム）の URL。空にすると、お問い合わせ画面に「準備中」と出す。
// 一般公開する前に設定する（プライバシーポリシーで、個人情報の開示などの請求の窓口にしているため）
export const CONTACT_FORM_URL = "https://forms.gle/Uo9GxTXQP9ZA3wTb6";

// 規約・ポリシーの制定日・改定日（内容を変えたら更新する）
export const LEGAL_UPDATED_AT = "2026年12月5日";

// 共有用の画像の既定（src/app/opengraph-image.tsx で作る）
export const DEFAULT_OG_IMAGE = "/opengraph-image";
