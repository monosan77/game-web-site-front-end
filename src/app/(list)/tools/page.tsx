import type { Metadata } from "next";
import { ContentListPage, generateListMetadata, type ListPageProps } from "@/app/(list)/_components/ContentListPage";

// ツール一覧（/tools）
export async function generateMetadata({ searchParams }: ListPageProps): Promise<Metadata> {
  return generateListMetadata(await searchParams, "TOOL");
}

export default async function ToolListPage({ searchParams }: ListPageProps) {
  return <ContentListPage searchParams={await searchParams} type="TOOL" />;
}
