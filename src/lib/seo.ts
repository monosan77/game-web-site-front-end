import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE, SITE_NAME } from "@/constants/site";

type PageMetadataOptions = {
  // ページのタイトル（ルートレイアウトの title.template で「| PlayHub」が付く）
  title: string;
  // 「| PlayHub」を付けず、title をそのまま使う（ホーム）
  absoluteTitle?: boolean;
  description: string;
  // 正規 URL のパス（クエリを含めてよい）。SITE_URL（metadataBase）からの相対
  path: string;
  // 共有用の画像。省略するとサイト共通の画像
  image?: string;
  // 検索結果に載せない（リンクはたどってよい）
  noindex?: boolean;
};

// ページごとのメタデータ（タイトル・説明・正規 URL・共有用の情報）を組み立てる。
// openGraph や twitter は子のページで書くと親の値がまるごと置き換わるため、画像も含めて毎回すべて指定する
export function pageMetadata({
  title,
  absoluteTitle,
  description,
  path,
  image,
  noindex,
}: PageMetadataOptions): Metadata {
  const images = [image ?? DEFAULT_OG_IMAGE];
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "ja_JP",
      title: fullTitle,
      description,
      url: path,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images,
    },
    // 一般公開前は、ルートレイアウトの noindex がすべてのページに効く（子で robots を指定しない限り）
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
