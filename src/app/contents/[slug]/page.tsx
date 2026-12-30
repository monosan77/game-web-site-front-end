import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { getAllContents, getContent, getContents } from "@/services/contents";
import type { ContentDetail } from "@/types/content";
import { ROUTES } from "@/constants/routes";
import { ContentHero } from "@/app/contents/[slug]/_components/ContentHero";
import { ContentTitle } from "@/app/contents/[slug]/_components/ContentTitle";
import { DescriptionCard } from "@/app/contents/[slug]/_components/DescriptionCard";
import { FaqCard } from "@/app/contents/[slug]/_components/FaqCard";
import { HowToPlayCard } from "@/app/contents/[slug]/_components/HowToPlayCard";
import { DetailBreadcrumb } from "@/app/contents/[slug]/_components/DetailBreadcrumb";
import { PlayActionsCard } from "@/app/contents/[slug]/_components/PlayActionsCard";
import { RankingSection } from "@/app/contents/[slug]/_components/RankingSection";
import { RankingTop3Card } from "@/app/contents/[slug]/_components/RankingTop3Card";
import { RelatedContents } from "@/app/contents/[slug]/_components/RelatedContents";
import { TagsCard } from "@/app/contents/[slug]/_components/TagsCard";
import { WarekiChartCard } from "@/app/contents/[slug]/_components/WarekiChartCard";
import { RELATED_CONTENTS_SIZE } from "@/app/contents/[slug]/_constants/detail";
import { rankingQueryOptions } from "@/app/contents/[slug]/_utils/rankingQuery";
import { detailTitle } from "@/app/contents/[slug]/_utils/detailTitle";
import { breadcrumbJsonLd, contentJsonLd, faqJsonLd } from "@/app/contents/[slug]/_utils/structuredData";
import { JsonLd } from "@/components/common/JsonLd";
import { pageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

// 登録されているすべてのゲーム・ツールのページをビルド時に作っておき、最初に開いた人も待たないようにする（ISR で1時間ごとに作り直す）。
// ビルドのあとに登録されたものは、初めて開かれたときに作る
export async function generateStaticParams() {
  const contents = await getAllContents();
  return contents.map((content) => ({ slug: content.slug }));
}

// 存在しない slug は 404 にする
async function getContentOrNotFound(slug: string): Promise<ContentDetail> {
  try {
    return await getContent(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      notFound();
    }
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentOrNotFound(slug);
  return pageMetadata({
    title: detailTitle(content),
    description:
      content.description ??
      `${content.title}は、登録なし・無料でブラウザから${content.type === "GAME" ? "遊べるゲーム" : "使えるツール"}です。`,
    path: ROUTES.detail(content.slug),
    image: content.thumbnailUrl ?? undefined,
    // 下書きは検索エンジンに載せない（一覧・サイトマップにも出ない）
    noindex: content.publishedAt === null,
  });
}

// コンテンツ詳細（ゲーム/ツール共通）。ランキングはゲームのみ表示する
export default async function ContentDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const content = await getContentOrNotFound(slug);
  const isGame = content.type === "GAME";

  // 同じ種類・同じカテゴリのコンテンツ（自分自身を除く）
  const relatedSize = RELATED_CONTENTS_SIZE[content.type];
  const sameCategory = await getContents({
    type: content.type,
    category: content.category.slug,
    size: relatedSize + 1,
  });
  const relatedContents = sameCategory.contents.filter((related) => related.id !== content.id).slice(0, relatedSize);

  const playHref = ROUTES.play(content.slug);

  // ランキングはサーバーで先に取得して、最初の HTML に入れる（検索エンジンや、JavaScript の前に見る人に「読み込み中」を見せない）。
  // この画面は1時間ごとに作り直すため、HTML のランキングは最大1時間古い。ブラウザで開いたあと、古ければ取り直す（useRanking）。
  // 取得に失敗しても画面は出し、ブラウザで取り直す（prefetchQuery は失敗を投げない）
  const queryClient = new QueryClient();
  if (isGame) {
    await queryClient.prefetchQuery(rankingQueryOptions(content.slug));
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
        <JsonLd data={contentJsonLd(content)} />
        <JsonLd data={breadcrumbJsonLd(content)} />
        {content.faq.length > 0 && <JsonLd data={faqJsonLd(content)} />}
        <DetailBreadcrumb type={content.type} title={content.title} />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_384px] lg:gap-10">
          <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
            <ContentHero content={content} />
            <ContentTitle content={content} />
            {/* サイドバーが下に回る lg 未満では、プレイボタンが埋もれないようタイトルの直後に出す */}
            <div className="lg:hidden">
              <PlayActionsCard contentId={content.id} slug={content.slug} type={content.type} playHref={playHref} />
            </div>
            <DescriptionCard content={content} />
            {content.slug === "wareki" && <WarekiChartCard />}
            {content.howToPlay && <HowToPlayCard type={content.type} howToPlay={content.howToPlay} />}
            {content.faq.length > 0 && <FaqCard faq={content.faq} />}
            {isGame && <RankingSection slug={content.slug} playHref={playHref} />}
            {relatedContents.length > 0 && <RelatedContents type={content.type} contents={relatedContents} />}
          </div>

          <aside className="flex flex-col gap-6">
            <div className="hidden lg:block">
              <PlayActionsCard contentId={content.id} slug={content.slug} type={content.type} playHref={playHref} />
            </div>
            {isGame && <RankingTop3Card slug={content.slug} />}
            {content.tags.length > 0 && <TagsCard tags={content.tags} />}
          </aside>
        </div>
      </div>
    </HydrationBoundary>
  );
}
