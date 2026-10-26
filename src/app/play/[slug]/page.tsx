import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api-client";
import { getContent } from "@/services/contents";
import type { ContentDetail } from "@/types/content";
import { GamePlayView } from "@/app/play/[slug]/_components/GamePlayView";
import { ToolPlayView } from "@/app/play/[slug]/_components/ToolPlayView";

type PageProps = {
  params: Promise<{ slug: string }>;
};

// ビルド時には生成せず、初回アクセス時に生成して ISR でキャッシュする
export async function generateStaticParams() {
  return [];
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
  return {
    title: content.type === "TOOL" ? `${content.title} | PlayHub` : `${content.title} をプレイ | PlayHub`,
    description: content.description ?? undefined,
  };
}

// プレイ画面（全画面。ヘッダー・フッターは components/layout/HideOnFullscreen で出さない）。
// ゲームはスコア・リザルト付きの外枠、ツールはヘッダーだけの外枠に載せる
export default async function PlayPage({ params }: PageProps) {
  const { slug } = await params;
  const content = await getContentOrNotFound(slug);

  if (content.type === "TOOL") {
    return <ToolPlayView slug={content.slug} title={content.title} />;
  }
  return <GamePlayView slug={content.slug} title={content.title} />;
}
