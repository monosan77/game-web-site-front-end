import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/site";
import { ROUTES } from "@/constants/routes";
import { getContents } from "@/services/contents";
import type { ContentSummary } from "@/types/content";

// 一覧の取得は 100 件ずつ
const PAGE_SIZE = 100;

// ISR で1時間ごとに作り直す（ゲーム・ツールを追加したら、遅くとも1時間で載る）
export const revalidate = 3600;

async function fetchAllContents(): Promise<ContentSummary[]> {
  const contents: ContentSummary[] = [];
  for (let page = 1; ; page++) {
    const result = await getContents({ page, size: PAGE_SIZE });
    contents.push(...result.contents);
    if (page >= result.pagination.totalPages) {
      return contents;
    }
  }
}

// 検索エンジンに伝えるページの一覧。検索から来てもらうページ（ホーム・一覧・詳細）だけを載せ、
// プレイ画面（詳細から入る）・ログインした人だけのページ・検索結果は載せない
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const contents = await fetchAllContents();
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
  ];
}
