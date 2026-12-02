"use client";

import Link from "next/link";
import { CircleUser, Heart, type LucideIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";
import { FavoriteCard } from "@/app/favorites/_components/FavoriteCard";
import { FavoritesPagination } from "@/app/favorites/_components/FavoritesPagination";
import { useFavoriteList } from "@/app/favorites/_hooks/useFavoriteList";
import { buildFavoritesHref } from "@/app/favorites/_utils/favoritesParams";

const GRID_CLASS = "grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5";

function FavoritesSkeleton() {
  return (
    <div className={GRID_CLASS} aria-busy="true" aria-label="読み込み中">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-[250px] animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}

type MessagePanelProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action: React.ReactNode;
};

function MessagePanel({ icon: Icon, title, description, action }: MessagePanelProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-16 text-center">
      <Icon size={28} strokeWidth={1.5} absoluteStrokeWidth className="text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <Text as="p" className="font-medium">
          {title}
        </Text>
        <Text as="p" variant="label" tone="muted" className="font-normal">
          {description}
        </Text>
      </div>
      {action}
    </div>
  );
}

function FavoritesBody({ page }: { page: number }) {
  const { data: me, isPending: mePending } = useMe();
  const { open } = useLoginModal();
  const loggedIn = Boolean(me);
  const { data, isPending, isError, refetch } = useFavoriteList(page, loggedIn);

  if (mePending || (loggedIn && isPending)) {
    return <FavoritesSkeleton />;
  }

  if (!loggedIn) {
    return (
      <MessagePanel
        icon={CircleUser}
        title="ログインが必要です"
        description="お気に入りを見るには、ログインしてください。"
        action={<Button onClick={() => open({ redirectTo: buildFavoritesHref(page) })}>ログイン</Button>}
      />
    );
  }

  if (isError || !data) {
    return (
      <MessagePanel
        icon={Heart}
        title="お気に入りを読み込めませんでした"
        description="時間をおいてから、もう一度お試しください。"
        action={<Button onClick={() => refetch()}>再読み込み</Button>}
      />
    );
  }

  const { favorites, pagination } = data;

  if (favorites.length === 0) {
    // 最後の1件を解除した場合など、ページ番号が範囲外になったとき
    if (pagination.totalCount > 0) {
      return (
        <MessagePanel
          icon={Heart}
          title="このページにはお気に入りがありません"
          description="1ページ目から表示し直してください。"
          action={
            <Link
              href={buildFavoritesHref(1)}
              className={buttonVariants({ variant: "outline", className: "font-bold" })}
            >
              1ページ目へ
            </Link>
          }
        />
      );
    }
    return (
      <MessagePanel
        icon={Heart}
        title="お気に入りはまだありません"
        description="気になるゲームやツールをお気に入りに追加しよう。"
        action={
          <Link
            href={ROUTES.contents("GAME")}
            className={buttonVariants({ variant: "outline", className: "font-bold" })}
          >
            ゲームを探す
          </Link>
        }
      />
    );
  }

  return (
    <>
      <Text as="p" tone="muted" className="text-base">
        {pagination.totalCount} 件のお気に入り
      </Text>
      <div className={GRID_CLASS}>
        {favorites.map((favorite) => (
          <FavoriteCard key={favorite.id} favorite={favorite} />
        ))}
      </div>
      <FavoritesPagination page={page} totalPages={pagination.totalPages} />
    </>
  );
}

// ログイン必須の画面。未ログインで直接アクセスした場合はログインを促す
export function FavoritesView({ page }: { page: number }) {
  return (
    <>
      <Text variant="title" as="h1" className="leading-9 tracking-[-0.75px]">
        お気に入り
      </Text>
      <FavoritesBody page={page} />
    </>
  );
}
