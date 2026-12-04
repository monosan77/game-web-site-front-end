import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { FavoritesView } from "@/app/favorites/_components/FavoritesView";
import { parsePage, type SearchParams } from "@/app/favorites/_utils/favoritesParams";

// ログインした人だけのページのため、検索結果に載せない
export const metadata: Metadata = {
  title: "お気に入り",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<SearchParams>;
};

// ログインユーザー個人のデータのみを表示するため、一覧はクライアントで取得する（docs/architecture.md 7章）。ページ番号は URL のクエリで管理する
export default async function FavoritesPage({ searchParams }: PageProps) {
  const page = parsePage(await searchParams);

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
      <Breadcrumb items={[{ label: "お気に入り" }]} />
      <FavoritesView page={page} />
    </div>
  );
}
