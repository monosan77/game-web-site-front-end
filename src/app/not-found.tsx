import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";

export const metadata: Metadata = {
  title: "ページが見つかりません",
};

// 存在しない URL・公開していないゲームを開いたとき（404）。検索結果に載らないよう、noindex は Next.js が付ける
export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center gap-6 px-4 py-20 text-center">
      <Text as="p" variant="label" tone="muted">
        404
      </Text>
      <Text variant="title">ページが見つかりません</Text>
      <Text tone="muted" className="leading-relaxed">
        URL が間違っているか、ページがなくなった可能性があります。
        <br />
        ゲームやツールは、下の一覧から探せます。
      </Text>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={ROUTES.contents("GAME")} className={buttonVariants()}>
          ゲーム一覧を見る
        </Link>
        <Link
          href={ROUTES.contents("TOOL")}
          className={buttonVariants({ variant: "outline", className: "border-border bg-card" })}
        >
          ツール一覧を見る
        </Link>
      </div>
      <Link href={ROUTES.home} className="text-sm text-muted-foreground hover:text-foreground">
        ホームへ戻る
      </Link>
    </div>
  );
}
