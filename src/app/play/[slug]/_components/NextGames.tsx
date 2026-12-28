import Link from "next/link";
import { ContentThumbnail } from "@/components/common/ContentThumbnail";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { trackEvent } from "@/lib/analytics";
import type { NextGame } from "@/app/play/[slug]/_utils/nextGames";

// リザルトの「次に遊ぶゲーム」。押すと、詳細画面を通らずにそのまま始められる
export function NextGames({ slug, games }: { slug: string; games: NextGame[] }) {
  return (
    <section aria-label="次に遊ぶゲーム" className="flex w-full flex-col gap-3 border-t border-border pt-4">
      <Text variant="label" as="h3">
        次はこのゲームで遊ぶ？
      </Text>
      <ul className="grid grid-cols-3 gap-2.5">
        {games.map((game) => (
          <li key={game.slug} className="min-w-0">
            {/* プレイ画面を履歴に残さないよう、次のプレイ画面で置き換える */}
            <Link
              href={ROUTES.play(game.slug)}
              replace
              onClick={() => trackEvent("select_next_game", { content_slug: slug, next_slug: game.slug })}
              className="group flex flex-col gap-1.5 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="relative block aspect-[3/2] w-full overflow-hidden rounded-xl border border-border transition-opacity group-hover:opacity-85">
                {/* すぐ下に名前が出るため、画像の説明は空にする */}
                <ContentThumbnail src={game.thumbnailUrl} alt="" sizes="120px" />
              </span>
              <span className="line-clamp-2 text-xs font-bold text-foreground">{game.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
