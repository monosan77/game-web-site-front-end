import { Suspense } from "react";
import { ListHeader } from "@/app/contents/(list)/_components/ListHeader";
import { ListNavigationProvider } from "@/app/contents/(list)/_components/ListNavigation";
import {
  ContentGridSkeleton,
  ListHeaderSkeleton,
  ListSummarySkeleton,
} from "@/app/contents/(list)/_components/ListSkeletons";

// ほかの画面（ホームなど）から一覧画面へ移るときにすぐ表示する（一覧の中の移動では使われない。ListNavigation 参照）。
// 見出しとタブは移動先の URL から作れるので本物を出し、件数と一覧だけをスケルトンにする（page.tsx と同じ見た目）
export default function ContentListLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
      {/* URL（useSearchParams）を使うため、URL が分からないビルド時の HTML 用に Suspense で囲む */}
      <Suspense fallback={<ListHeaderSkeleton />}>
        <ListNavigationProvider>
          <ListHeader summary={<ListSummarySkeleton />} />
        </ListNavigationProvider>
      </Suspense>
      <ContentGridSkeleton />
    </div>
  );
}
