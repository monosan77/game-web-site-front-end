import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentCard } from "@/components/common/ContentCard";
import { getCategories } from "@/services/categories";
import { getContents } from "@/services/contents";
import { ContentListEmpty } from "@/app/(list)/_components/ContentListEmpty";
import { ListHeader } from "@/app/(list)/_components/ListHeader";
import { ListNavigationProvider, PendingSwap } from "@/app/(list)/_components/ListNavigation";
import { ContentGridSkeleton, ListSummarySkeleton } from "@/app/(list)/_components/ListSkeletons";
import { Pagination } from "@/app/(list)/_components/Pagination";
import type { ContentType } from "@/types/content";
import { pageMetadata } from "@/lib/seo";
import {
  DEFAULT_SORT,
  LIST_DESCRIPTION,
  LIST_PAGE_SIZE,
  LIST_SEO_TITLE,
  LIST_TEXT,
} from "@/app/(list)/_constants/list";
import { buildListHref, parseListParams, type ListParams, type SearchParams } from "@/app/(list)/_utils/listParams";

// 一覧の各画面（/contents・/games・/tools）の page.tsx が受け取る props
export type ListPageProps = {
  searchParams: Promise<SearchParams>;
};

// 種類（パスで決まる。undefined はすべて）ごとの一覧画面のメタデータ
export async function generateListMetadata(searchParams: SearchParams, type?: ContentType): Promise<Metadata> {
  const params = parseListParams(searchParams, type);
  const title = LIST_SEO_TITLE[params.type ?? "ALL"];
  return pageMetadata({
    title: params.page > 1 ? `${title}（${params.page}ページ目）` : title,
    description: LIST_DESCRIPTION[params.type ?? "ALL"],
    // 並び順・カテゴリの違いは同じ一覧として扱い、種類とページだけの URL を正規 URL にする
    path: buildListHref({ type: params.type, sort: DEFAULT_SORT, page: params.page }),
    // キーワード検索の結果は、検索語ごとに中身の薄いページができるため載せない
    noindex: Boolean(params.keyword),
  });
}

// 開いてすぐ見える1行目のカードの数（PC の幅で5列）
const EAGER_IMAGE_COUNT = 5;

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
      {/* カードの題名（h3）の1つ上の見出し。画面には出さない */}
      <h2 className="sr-only">{LIST_TEXT[params.type ?? "ALL"].noun}の一覧</h2>
      {contents.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-5 lg:grid-cols-5">
          {contents.map((content, index) => (
            <ContentCard key={content.id} content={content} eagerImage={index < EAGER_IMAGE_COUNT} />
          ))}
        </div>
      ) : (
        <ContentListEmpty params={params} outOfRange={outOfRange} />
      )}

      <Pagination params={params} totalPages={pagination.totalPages} />
    </>
  );
}

// コンテンツ一覧（ゲーム/ツール共通）。種類はパス（/games・/tools・/contents）、検索語・並び順・カテゴリ・ページは URL のクエリで管理する。
// 一覧の中の移動は ListNavigation で行い、押した瞬間に見出し・タブを切り替えて、件数と一覧をスケルトンにする（PendingSwap）。
// 初めて開いたときは、見出しを先に表示し、件数と一覧は取得できたところから表示する（Suspense）
export async function ContentListPage({ searchParams, type }: { searchParams: SearchParams; type?: ContentType }) {
  const params = parseListParams(searchParams, type);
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
