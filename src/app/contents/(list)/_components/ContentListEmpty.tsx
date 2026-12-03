import { SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { buildListHref, type ListParams } from "@/app/contents/(list)/_utils/listParams";
import { ListLink } from "@/app/contents/(list)/_components/ListNavigation";

// 検索・絞り込みの結果が0件のとき、またはページ番号が範囲外のとき
export function ContentListEmpty({ params, outOfRange }: { params: ListParams; outOfRange: boolean }) {
  const resetHref = outOfRange
    ? buildListHref(params, { page: 1 })
    : buildListHref({ type: params.type, sort: params.sort, page: 1 });

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-16 text-center">
      <SearchX size={28} strokeWidth={1.5} absoluteStrokeWidth className="text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <Text as="p" className="font-medium">
          {outOfRange ? "このページにはコンテンツがありません" : "条件に一致するコンテンツが見つかりませんでした"}
        </Text>
        <Text as="p" variant="label" tone="muted" className="font-normal">
          {outOfRange
            ? "1ページ目から表示し直してください。"
            : "キーワードや絞り込みを変えて、もう一度お試しください。"}
        </Text>
      </div>
      <ListLink href={resetHref} className={buttonVariants({ variant: "outline", className: "font-bold" })}>
        {outOfRange ? "1ページ目へ" : "条件をクリア"}
      </ListLink>
    </div>
  );
}
