import { cn } from "@/lib/utils";
import { SORT_OPTIONS } from "@/app/contents/(list)/_constants/list";
import { buildListHref, type ListParams } from "@/app/contents/(list)/_utils/listParams";
import { ListLink } from "@/app/contents/(list)/_components/ListNavigation";

// 並び替え（新着順／人気順／名前順）。切り替えたら1ページ目に戻す
export function SortTabs({ params }: { params: ListParams }) {
  return (
    <nav aria-label="並び替え" className="flex shrink-0 gap-1 rounded-full border border-border bg-secondary p-1">
      {SORT_OPTIONS.map(({ value, label }) => {
        const active = params.sort === value;
        return (
          <ListLink
            key={value}
            href={buildListHref(params, { sort: value, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </ListLink>
        );
      })}
    </nav>
  );
}
