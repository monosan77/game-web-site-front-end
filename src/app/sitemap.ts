import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/site";
import { ROUTES } from "@/constants/routes";
import { getAllContents } from "@/services/contents";

// ISR で1時間ごとに作り直す（ゲーム・ツールを追加したら、遅くとも1時間で載る）
export const revalidate = 3600;

// 検索エンジンに伝えるページの一覧。検索から来てもらうページ（ホーム・一覧・詳細）と、サイトの信頼性を示すページ（運営者情報・規約など）を載せ、
// プレイ画面（詳細から入る）・ログインした人だけのページ・検索結果は載せない
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const contents = await getAllContents();
  const url = (path: string) => `${SITE_URL}${path}`;

  return [
    { url: url(ROUTES.home), changeFrequency: "daily", priority: 1 },
    { url: url(ROUTES.contents("GAME")), changeFrequency: "daily", priority: 0.8 },
    { url: url(ROUTES.contents("TOOL")), changeFrequency: "daily", priority: 0.8 },
    { url: url(ROUTES.contents()), changeFrequency: "daily", priority: 0.6 },
    ...contents.map((content) => ({
      // 更新日時（lastModified）は載せない。API に更新日時がなく、作成日時では説明文などを直したときに正しくならないため
      url: url(ROUTES.detail(content.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...[ROUTES.about, ROUTES.privacy, ROUTES.terms, ROUTES.contact].map((path) => ({
      url: url(path),
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ];
}
