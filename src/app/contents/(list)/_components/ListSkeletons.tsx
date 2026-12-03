import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import { LIST_PAGE_SIZE } from "@/app/contents/(list)/_constants/list";

// 一覧の取得中に表示する仮の表示（スケルトン）。
// 表示が切り替わったときに画面が動かないよう、本物と同じ部品・同じ文字で作り、文字を透明にして背景だけを見せる
// （箱を置くと、行の高さやボタンの高さが本物とわずかに変わるため）

const PULSE = "animate-pulse rounded bg-muted motion-reduce:animate-none";
// 文字の形はそのままで見えなくする
const HIDDEN_TEXT = cn(PULSE, "select-none text-transparent");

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

// 「N 件のゲーム」の行（ListHeader の <p> の中に置く）
export function ListSummarySkeleton() {
  return (
    <span aria-hidden className={HIDDEN_TEXT}>
      00 件のコンテンツ
    </span>
  );
}

// ContentCard と同じ並び・大きさ（中の見出しなどは読み上げない）
function ContentCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
    >
      <div className="h-36 w-full shrink-0 animate-pulse bg-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-2 p-3.5">
        <Text as="p" variant="micro" tone="inherit">
          <span className={HIDDEN_TEXT}>カテゴリ</span>
        </Text>
        <Text variant="subheading" className="text-sm">
          <span className={HIDDEN_TEXT}>ゲームのタイトル</span>
        </Text>
        <div className={cn(buttonVariants({ size: "sm" }), PULSE, "w-full rounded-2xl")} />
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
