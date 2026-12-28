import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api-client";
import { getAllContents, getContent } from "@/services/contents";
import type { ContentDetail } from "@/types/content";
import { ROUTES } from "@/constants/routes";
import { pageMetadata } from "@/lib/seo";
import { GamePlayView } from "@/app/play/[slug]/_components/GamePlayView";
import { ToolPlayView } from "@/app/play/[slug]/_components/ToolPlayView";
import { toNextGameCandidates } from "@/app/play/[slug]/_utils/nextGames";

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
    title: content.type === "TOOL" ? content.title : `${content.title} をプレイ`,
    description: content.description ?? content.title,
    path: ROUTES.play(content.slug),
    image: content.thumbnailUrl ?? undefined,
    // 中身はゲーム・ツールの画面だけのため、検索からの入口は詳細画面にまとめる（リンクはたどってよい）
    noindex: true,
  });
}

// プレイ画面（全画面。ヘッダー・フッターは components/layout/HideOnFullscreen で出さない）。
// ゲームはスコア・リザルト付きの外枠、ツールはヘッダーだけの外枠に載せる
export default async function PlayPage({ params }: PageProps) {
  const { slug } = await params;
  const content = await getContentOrNotFound(slug);

  if (content.type === "TOOL") {
    return <ToolPlayView slug={content.slug} title={content.title} />;
  }
  const nextGameCandidates = toNextGameCandidates(await getAllContents(), content.slug, content.category.slug);
  return (
    // リザルトから次のゲームへ移ったとき、前のゲームのスコアなどが残らないよう key で作り直す
    <GamePlayView
      key={content.slug}
      slug={content.slug}
      title={content.title}
      nextGameCandidates={nextGameCandidates}
    />
  );
}
