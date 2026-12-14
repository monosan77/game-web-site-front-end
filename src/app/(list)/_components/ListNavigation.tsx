"use client";

import {
  createContext,
  startTransition,
  use,
  useOptimistic,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// 一覧画面の中の移動（種類・並び順・ページ送り・検索・カテゴリ解除）。
// 種類はパス（/games・/tools・/contents）、それ以外はクエリで表す。クエリだけが変わる移動では、Next.js は新しい一覧が
// できるまで前の画面を表示し続ける（loading.tsx も出ない）。
// そこで移動を transition の中で行い、押した瞬間に「移動先の URL」と「取得中」を楽観的に画面へ反映する。
// 取得中は見出し・タブを移動先の状態で表示し、件数と一覧をスケルトンにする（ListHeader・PendingSwap）。
// 参考: node_modules/next/dist/docs/app/guides/interactive-apps.md（Filter with pending feedback）

type NavigateOptions = {
  // 検索語の入力中など、履歴を増やさない移動
  replace?: boolean;
  scroll?: boolean;
};

type ListNavigation = {
  // 取得中なら移動先の、そうでなければ今の URL のパスとクエリ
  pathname: string;
  query: URLSearchParams;
  pending: boolean;
  navigate: (href: string, options?: NavigateOptions) => void;
};

const ListNavigationContext = createContext<ListNavigation | null>(null);

export function ListNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const currentPathname = usePathname();
  const searchParams = useSearchParams();
  const [location, setOptimisticLocation] = useOptimistic({
    pathname: currentPathname,
    query: searchParams.toString(),
  });
  const [pending, setPending] = useOptimistic(false);

  function navigate(href: string, { replace = false, scroll = true }: NavigateOptions = {}) {
    startTransition(() => {
      const url = new URL(href, window.location.origin);
      setOptimisticLocation({ pathname: url.pathname, query: url.searchParams.toString() });
      setPending(true);
      // transition の中で移動すると、新しい一覧が表示されるまで pending のままになる
      router[replace ? "replace" : "push"](href, { scroll });
    });
  }

  return (
    <ListNavigationContext
      value={{ pathname: location.pathname, query: new URLSearchParams(location.query), pending, navigate }}
    >
      {children}
    </ListNavigationContext>
  );
}

export function useListNavigation(): ListNavigation {
  const context = use(ListNavigationContext);
  if (!context) {
    throw new Error("useListNavigation は ListNavigationProvider の中で使う");
  }
  return context;
}

type ListLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string };

// 一覧画面の中の移動に使うリンク。リンクとしての動き（新しいタブで開く・先読み）はそのままにする
export function ListLink({ href, ...props }: ListLinkProps) {
  const { navigate } = useListNavigation();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Ctrl / ⌘ / Shift クリックや中クリックは、ブラウザの動き（新しいタブなど）に任せる
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    navigate(href);
  }

  return <Link href={href} onClick={handleClick} {...props} />;
}

// 取得中は fallback（スケルトン）を、それ以外は中身を表示する
export function PendingSwap({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const { pending } = useListNavigation();
  return pending ? fallback : children;
}
