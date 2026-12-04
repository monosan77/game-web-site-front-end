import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentCard } from "@/components/common/ContentCard";
import { getCategories } from "@/services/categories";
import { getContents } from "@/services/contents";
import { ContentListEmpty } from "@/app/contents/(list)/_components/ContentListEmpty";
import { ListHeader } from "@/app/contents/(list)/_components/ListHeader";
import { ListNavigationProvider, PendingSwap } from "@/app/contents/(list)/_components/ListNavigation";
import { ContentGridSkeleton, ListSummarySkeleton } from "@/app/contents/(list)/_components/ListSkeletons";
import { Pagination } from "@/app/contents/(list)/_components/Pagination";
import { pageMetadata } from "@/lib/seo";
import { DEFAULT_SORT, LIST_DESCRIPTION, LIST_PAGE_SIZE, LIST_TEXT } from "@/app/contents/(list)/_constants/list";
import {
  buildListHref,
  parseListParams,
  type ListParams,
  type SearchParams,
} from "@/app/contents/(list)/_utils/listParams";

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = parseListParams(await searchParams);
  const text = LIST_TEXT[params.type ?? "ALL"];
  return pageMetadata({
    title: params.page > 1 ? `${text.title}（${params.page}ページ目）` : text.title,
    description: LIST_DESCRIPTION[params.type ?? "ALL"],
    // 並び順・カテゴリの違いは同じ一覧として扱い、種類とページだけの URL を正規 URL にする
    path: buildListHref({ type: params.type, sort: DEFAULT_SORT, page: params.page }),
    // キーワード検索の結果は、検索語ごとに中身の薄いページができるため載せない
    noindex: Boolean(params.keyword),
  });
}

// 件数の行と一覧で同じものを呼ぶ（同じ描画の中の同じ fetch は Next.js が1回にまとめる）
function fetchList(params: ListParams) {
  return getContents({
    type: params.type,
    keyword: params.keyword,
    category: params.category,
    sort: params.sort,
    page: params.page,
    size: LIST_PAGE_SIZE,
  });
}

async function ListSummary({ params }: { params: ListParams }) {
  const { pagination } = await fetchList(params);
  const text = LIST_TEXT[params.type ?? "ALL"];
  return params.keyword
    ? `「${params.keyword}」の検索結果：${pagination.totalCount} 件`
    : `${pagination.totalCount} 件の${text.noun}`;
}

async function ContentGrid({ params }: { params: ListParams }) {
  const { contents, pagination } = await fetchList(params);
  const outOfRange = contents.length === 0 && pagination.totalCount > 0;

  return (
    <>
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
    </>
  );
}

// コンテンツ一覧（ゲーム/ツール共通）。種類・検索語・並び順・カテゴリ・ページは URL のクエリで管理する。
// 一覧の中の移動は ListNavigation で行い、押した瞬間に見出し・タブを切り替えて、件数と一覧をスケルトンにする（PendingSwap）。
// 初めて開いたときは、見出しを先に表示し、件数と一覧は取得できたところから表示する（Suspense）
export default async function ContentListPage({ searchParams }: PageProps) {
  const params = parseListParams(await searchParams);
  const key = buildListHref(params);
  const categoryName = params.category
    ? (await getCategories()).find((c) => c.slug === params.category)?.name
    : undefined;

  return (
    <ListNavigationProvider>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
        <ListHeader
          categoryName={categoryName}
          summary={
            <PendingSwap fallback={<ListSummarySkeleton />}>
              <Suspense key={key} fallback={<ListSummarySkeleton />}>
                <ListSummary params={params} />
              </Suspense>
            </PendingSwap>
          }
        />

        <PendingSwap fallback={<ContentGridSkeleton />}>
          <Suspense key={key} fallback={<ContentGridSkeleton />}>
            <ContentGrid params={params} />
          </Suspense>
        </PendingSwap>
      </div>
    </ListNavigationProvider>
  );
}
