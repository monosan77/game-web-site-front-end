import { LIST_PAGE_SIZE } from "@/app/contents/(list)/_constants/list";

// 一覧の取得中に表示する仮の表示（スケルトン）。ContentCard・ContentGrid と同じ大きさ・並びにして、表示が切り替わったときにずれないようにする

const PULSE = "animate-pulse rounded bg-muted motion-reduce:animate-none";

// 見出し・タブ・検索の行（URL がまだ分からない、ビルド時に作る HTML でだけ使う。画面の移動中は本物の ListHeader が出る）
export function ListHeaderSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className={`h-5 w-32 ${PULSE}`} />
      <div className="flex flex-col gap-2">
        <div className={`h-9 w-48 ${PULSE}`} />
        <div className={`h-6 w-32 ${PULSE}`} />
      </div>
      <div className={`h-9 w-72 rounded-2xl ${PULSE}`} />
      <div className={`h-[38px] w-full max-w-[448px] rounded-full ${PULSE}`} />
    </div>
  );
}

// 「N 件のゲーム」の行
export function ListSummarySkeleton() {
  return <span aria-hidden className={`inline-block h-6 w-32 align-middle ${PULSE}`} />;
}

function ContentCardSkeleton() {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="h-36 w-full animate-pulse bg-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-2 p-3.5">
        <div className={`h-3 w-16 ${PULSE}`} />
        <div className={`h-5 w-3/4 ${PULSE}`} />
        <div className="h-8 w-full animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function ContentGridSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="一覧を読み込み中"
      className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-5 lg:grid-cols-5"
    >
      {Array.from({ length: LIST_PAGE_SIZE }, (_, i) => (
        <ContentCardSkeleton key={i} />
      ))}
    </div>
  );
}
