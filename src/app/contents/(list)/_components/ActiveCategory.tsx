import { X } from "lucide-react";
import { buildListHref, type ListParams } from "@/app/contents/(list)/_utils/listParams";
import { ListLink } from "@/app/contents/(list)/_components/ListNavigation";

type ActiveCategoryProps = {
  params: ListParams;
  categoryName: string;
};

// URL の ?category= で絞り込み中のときだけ表示し、× で解除できるようにする
// （カテゴリを選ぶ UI はデザインができてから追加する）
export function ActiveCategory({ params, categoryName }: ActiveCategoryProps) {
  return (
    <ListLink
      href={buildListHref(params, { category: undefined, page: 1 })}
      aria-label={`カテゴリ「${categoryName}」の絞り込みを解除`}
      className="flex shrink-0 items-center gap-1.5 self-center rounded-full border border-border bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-muted"
    >
      カテゴリ: {categoryName}
      <X size={14} />
    </ListLink>
  );
}
