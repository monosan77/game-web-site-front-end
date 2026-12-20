import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/site";
import { ROUTES } from "@/constants/routes";
import { getAllContents } from "@/services/contents";
import type { ContentSummary, ContentType } from "@/types/content";

// ISR で1時間ごとに作り直す（ゲーム・ツールを追加したら、遅くとも1時間で載る）
export const revalidate = 3600;

// 検索エンジンに伝えるページの一覧。検索から来てもらうページ（ホーム・一覧・詳細）と、サイトの信頼性を示すページ（運営者情報・規約など）を載せ、
// プレイ画面（詳細から入る）・ログインした人だけのページ・検索結果は載せない。
// ゲームとツールを合わせた一覧（/contents）は、/games と /tools と中身が重なるため載せない（検索結果には載ってよい）
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const contents = await getAllContents();
  const url = (path: string) => `${SITE_URL}${path}`;

  // 更新日（lastmod）は、ゲーム・ツールの中身を変えた日時（updatedAt）。一覧とホームは、載っているものの中で一番新しい日時
  // （公開・追加したときも、そのときの updatedAt が新しくなる）。規約などのページは更新日を載せない
  // 時差の書き方が違っても比べられるよう、日時に直して比べる
  const latest = (items: ContentSummary[]) =>
    items.reduce<string | undefined>(
      (max, c) => (max === undefined || Date.parse(c.updatedAt) > Date.parse(max) ? c.updatedAt : max),
      undefined,
    );
  const ofType = (type: ContentType) => contents.filter((content) => content.type === type);

  return [
    { url: url(ROUTES.home), lastModified: latest(contents), changeFrequency: "daily", priority: 1 },
    {
      url: url(ROUTES.contents("GAME")),
      lastModified: latest(ofType("GAME")),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: url(ROUTES.contents("TOOL")),
      lastModified: latest(ofType("TOOL")),
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...contents.map((content) => ({
      url: url(ROUTES.detail(content.slug)),
      lastModified: content.updatedAt,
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
