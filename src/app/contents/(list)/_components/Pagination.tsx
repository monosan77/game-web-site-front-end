import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildListHref, type ListParams } from "@/app/contents/(list)/_utils/listParams";
import { getPageItems } from "@/app/contents/(list)/_utils/pagination";
import { ListLink } from "@/app/contents/(list)/_components/ListNavigation";

const circle =
  "flex size-9 items-center justify-center rounded-full border border-border bg-card text-sm font-medium text-muted-foreground";

type PaginationProps = {
  params: ListParams;
  totalPages: number;
};

export function Pagination({ params, totalPages }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const current = params.page;
  const hasPrev = current > 1;
  const hasNext = current < totalPages;

  return (
    <nav aria-label="ページ送り" className="flex items-center justify-center gap-1.5">
      {hasPrev ? (
        <ListLink
          href={buildListHref(params, { page: current - 1 })}
          aria-label="前のページ"
          className={cn(circle, "transition-colors hover:bg-muted")}
        >
          <ChevronLeft size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
        </ListLink>
      ) : (
        <span aria-hidden className={cn(circle, "text-muted-foreground/30")}>
          <ChevronLeft size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
        </span>
      )}

      {getPageItems(current, totalPages).map((item, i) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${i}`}
            className="flex size-9 items-center justify-center text-sm text-muted-foreground/60"
          >
            …
          </span>
        ) : item === current ? (
          <span
            key={item}
            aria-current="page"
            className="flex size-[38px] items-center justify-center rounded-full bg-primary text-[15px] font-medium text-primary-foreground shadow-sm"
          >
            {item}
          </span>
        ) : (
          <ListLink
            key={item}
            href={buildListHref(params, { page: item })}
            aria-label={`${item}ページ目`}
            className={cn(circle, "transition-colors hover:bg-muted hover:text-foreground")}
          >
            {item}
          </ListLink>
        ),
      )}

      {hasNext ? (
        <ListLink
          href={buildListHref(params, { page: current + 1 })}
          aria-label="次のページ"
          className={cn(circle, "transition-colors hover:bg-muted")}
        >
          <ChevronRight size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
        </ListLink>
      ) : (
        <span aria-hidden className={cn(circle, "text-muted-foreground/30")}>
          <ChevronRight size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
        </span>
      )}
    </nav>
  );
}
