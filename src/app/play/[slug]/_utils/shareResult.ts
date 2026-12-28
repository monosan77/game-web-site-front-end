import { ROUTES } from "@/constants/routes";
import { SITE_NAME, SITE_URL } from "@/constants/site";

export type ShareContent = { text: string; url: string };

// 共有する文と URL。受け取った人はまず遊び方が見られるよう、詳細画面を開いてもらう。
// 共有から来た人を GA4 の流入元で見分けられるよう、utm を付ける（正規 URL は canonical で決まるため、検索には影響しない）
export function shareContent(slug: string, title: string, score: number): ShareContent {
  return {
    text: `${SITE_NAME}の「${title}」で ${score.toLocaleString("ja-JP")} 点！`,
    url: `${SITE_URL}${ROUTES.detail(slug)}?utm_source=result_share&utm_medium=social`,
  };
}

// X の投稿画面（文と URL を入れた状態で開く。投稿するかは本人が決める）
export function xPostUrl({ text, url }: ShareContent): string {
  return `https://x.com/intent/post?${new URLSearchParams({ text, url })}`;
}
