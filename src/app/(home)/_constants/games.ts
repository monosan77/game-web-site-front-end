import type { Game } from "@/app/(home)/_types/game";

export const GAMES: Game[] = [
  {
    slug: "memory-match",
    title: "メモリーマッチ",
    category: "パズル",
    accentColor: "#6366f1",
    thumbnail: "/images/home/thumb-memory-match.png",
    isNew: true,
  },
  {
    slug: "slide-puzzle",
    title: "スライドパズル",
    category: "パズル",
    accentColor: "#f59e0b",
    thumbnail: "/images/home/thumb-slide-puzzle.png",
    isNew: true,
  },
  {
    slug: "word-quest",
    title: "ワードクエスト",
    category: "クイズ",
    accentColor: "#10b981",
    thumbnail: "/images/home/thumb-word-quest.png",
  },
  {
    slug: "block-drop",
    title: "ブロックドロップ",
    category: "アクション",
    accentColor: "#ec4899",
    thumbnail: "/images/home/thumb-block-drop.png",
  },
];

export const FEATURED_GAME = {
  ...GAMES[0],
  emoji: "🃏",
  description: "カードをめくってペアを揃えよう。記憶力が試される定番パズル。",
};
