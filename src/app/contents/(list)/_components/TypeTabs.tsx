import { cn } from "@/lib/utils";
import { TYPE_TABS } from "@/app/contents/(list)/_constants/list";
import { buildListHref, type ListParams } from "@/app/contents/(list)/_utils/listParams";
import { ListLink } from "@/app/contents/(list)/_components/ListNavigation";

// 種類の切り替え（すべて／ゲーム／ツール）。切り替えたら1ページ目に戻す
export function TypeTabs({ params }: { params: ListParams }) {
  return (
    <nav aria-label="種類で絞り込み" className="flex flex-wrap gap-2">
      {TYPE_TABS.map(({ type, label, icon: Icon }) => {
        const active = params.type === type;
        return (
          <ListLink
            key={label}
            href={buildListHref(params, { type, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-1 rounded-2xl px-4 py-2 text-sm font-bold transition-colors sm:px-6",
              active ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon size={15} strokeWidth={active ? 7 / 6 : 1.25} absoluteStrokeWidth />
            {label}
          </ListLink>
        );
      })}
    </nav>
  );
}
