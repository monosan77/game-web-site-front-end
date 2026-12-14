import type { Metadata } from "next";
import { ContentListPage, generateListMetadata, type ListPageProps } from "@/app/(list)/_components/ContentListPage";

// ゲームとツールの両方の一覧（/contents）。ヘッダーの検索の送り先でもある
export async function generateMetadata({ searchParams }: ListPageProps): Promise<Metadata> {
  return generateListMetadata(await searchParams);
}

export default async function AllContentsListPage({ searchParams }: ListPageProps) {
  return <ContentListPage searchParams={await searchParams} />;
}
