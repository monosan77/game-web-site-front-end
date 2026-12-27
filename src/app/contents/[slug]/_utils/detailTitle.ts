import type { ContentDetail, ContentType } from "@/types/content";

// 検索されやすい言葉（無料・ブラウザ）を、名前のうしろに付ける
const TITLE_SUFFIX: Record<ContentType, string> = {
  GAME: "｜無料で遊べるブラウザゲーム",
  TOOL: "｜無料で使えるオンラインツール",
};

// 個別に決めたタイトル（slug ごと。「| ピコプラ」は自動で付く）。
// Search Console で実際に検索されている言葉と、そのゲーム・ツールならではの点が、検索結果で伝わるようにする。
// 画面の見出し（h1）はゲームの名前のままにする。実際にできることだけを書く
const TITLES: Readonly<Record<string, string>> = {
  "hasami-shogi": "はさみ将棋｜無料でコンピューターと対戦（強さ6段階）",
  snake: "スネークゲーム（ヘビゲーム）｜無料・登録なしで遊べる",
  wareki: "和暦・西暦・年齢早見表｜生まれ年から年齢と干支が分かる",
};

export function detailTitle({ slug, title, type }: Pick<ContentDetail, "slug" | "title" | "type">): string {
  return TITLES[slug] ?? `${title}${TITLE_SUFFIX[type]}`;
}
