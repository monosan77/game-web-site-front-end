import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ContentCard } from "@/components/common/ContentCard";
import { Text } from "@/components/ui/Text";
import { getCategories } from "@/services/categories";
import { getContents } from "@/services/contents";
import { ActiveCategory } from "@/app/contents/(list)/_components/ActiveCategory";
import { ContentListEmpty } from "@/app/contents/(list)/_components/ContentListEmpty";
import { ContentSearchForm } from "@/app/contents/(list)/_components/ContentSearchForm";
import { Pagination } from "@/app/contents/(list)/_components/Pagination";
import { SortTabs } from "@/app/contents/(list)/_components/SortTabs";
import { TypeTabs } from "@/app/contents/(list)/_components/TypeTabs";
import { LIST_PAGE_SIZE, LIST_TEXT } from "@/app/contents/(list)/_constants/list";
import { parseListParams, type SearchParams } from "@/app/contents/(list)/_utils/listParams";

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = parseListParams(await searchParams);
  return { title: `${LIST_TEXT[params.type ?? "ALL"].title} | PlayHub` };
}

// コンテンツ一覧（ゲーム/ツール共通）。種類・検索語・並び順・カテゴリ・ページは URL のクエリで管理する
export default async function ContentListPage({ searchParams }: PageProps) {
  const params = parseListParams(await searchParams);
  const text = LIST_TEXT[params.type ?? "ALL"];

  const [result, categories] = await Promise.all([
    getContents({
      type: params.type,
      keyword: params.keyword,
      category: params.category,
      sort: params.sort,
      page: params.page,
      size: LIST_PAGE_SIZE,
    }),
    params.category ? getCategories() : Promise.resolve([]),
  ]);

  const { contents, pagination } = result;
  const categoryName = params.category
    ? (categories.find((c) => c.slug === params.category)?.name ?? params.category)
    : undefined;
  const outOfRange = contents.length === 0 && pagination.totalCount > 0;

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
      <Breadcrumb items={[{ label: text.title }]} />

      <div className="flex flex-col gap-2">
        <Text variant="title" as="h1" className="leading-9 tracking-[-0.75px]">
          {text.title}
        </Text>
        <Text as="p" tone="muted" className="text-base">
          {params.keyword
            ? `「${params.keyword}」の検索結果：${pagination.totalCount} 件`
            : `${pagination.totalCount} 件の${text.noun}`}
        </Text>
      </div>

      <TypeTabs params={params} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <ContentSearchForm params={params} />
        <SortTabs params={params} />
        {categoryName && <ActiveCategory params={params} categoryName={categoryName} />}
      </div>

      {contents.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-5 lg:grid-cols-5">
          {contents.map((content) => (
            <ContentCard key={content.id} content={content} />
          ))}
        </div>
      ) : (
        <ContentListEmpty params={params} outOfRange={outOfRange} />
      )}

      <Pagination params={params} totalPages={pagination.totalPages} />
    </div>
  );
}
