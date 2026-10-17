import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import { buildFavoritesHref } from "@/app/favorites/_utils/favoritesParams";

const circle =
  "flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground";

function PageLink({ page, label, children }: { page: number | null; label: string; children: React.ReactNode }) {
  if (page === null) {
    return (
      <span aria-hidden className={cn(circle, "text-muted-foreground/30")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={buildFavoritesHref(page)} aria-label={label} className={cn(circle, "transition-colors hover:bg-muted")}>
      {children}
    </Link>
  );
}

export function FavoritesPagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="ページ送り" className="flex items-center justify-center gap-3">
      <PageLink page={page > 1 ? page - 1 : null} label="前のページ">
        <ChevronLeft size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
      </PageLink>
      <Text as="span" tone="muted" aria-current="page">
        {page} / {totalPages}
      </Text>
      <PageLink page={page < totalPages ? page + 1 : null} label="次のページ">
        <ChevronRight size={16} strokeWidth={4 / 3} absoluteStrokeWidth />
      </PageLink>
    </nav>
  );
}
