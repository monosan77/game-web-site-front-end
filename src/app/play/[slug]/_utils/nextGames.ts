import { DEDICATED_PAGES } from "@/constants/routes";
import type { ContentSummary } from "@/types/content";

// リザルトの「次に遊ぶゲーム」の候補（画面に渡す分だけに絞る）
export type NextGame = {
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  // 今のゲームと同じカテゴリか
  sameCategory: boolean;
};

// 出す数と、そのうち同じカテゴリから選ぶ数（残りはほかのカテゴリから選び、いろいろなゲームを知ってもらう）
export const NEXT_GAMES_SIZE = 3;
const SAME_CATEGORY_SIZE = 2;

// 今のゲームを除いた候補。専用のページを持つゲーム（深淵の墓標）は PC でしか遊べないため入れない
export function toNextGameCandidates(games: ContentSummary[], slug: string, categorySlug: string): NextGame[] {
  return games
    .filter((game) => game.type === "GAME" && game.slug !== slug && !(game.slug in DEDICATED_PAGES))
    .map((game) => ({
      slug: game.slug,
      title: game.title,
      thumbnailUrl: game.thumbnailUrl,
      sameCategory: game.category.slug === categorySlug,
    }));
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// 候補から選ぶ。遊び終わるたびに違うゲームが出る。どちらかが足りなければ、もう一方で埋める
export function pickNextGames(candidates: NextGame[], random: () => number = Math.random): NextGame[] {
  const same = shuffled(
    candidates.filter((game) => game.sameCategory),
    random,
  );
  const others = shuffled(
    candidates.filter((game) => !game.sameCategory),
    random,
  );
  const picked = [...same.slice(0, SAME_CATEGORY_SIZE), ...others, ...same.slice(SAME_CATEGORY_SIZE)];
  return picked.slice(0, NEXT_GAMES_SIZE);
}
