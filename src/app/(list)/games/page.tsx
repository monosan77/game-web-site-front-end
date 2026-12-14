import type { Metadata } from "next";
import { ContentListPage, generateListMetadata, type ListPageProps } from "@/app/(list)/_components/ContentListPage";

// ゲーム一覧（/games）
export async function generateMetadata({ searchParams }: ListPageProps): Promise<Metadata> {
  return generateListMetadata(await searchParams, "GAME");
}

export default async function GameListPage({ searchParams }: ListPageProps) {
  return <ContentListPage searchParams={await searchParams} type="GAME" />;
}
