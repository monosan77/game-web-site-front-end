// トランプのカードの共通の決まり（ソリティアなど、トランプを使うゲームで共通）。
// カードは 0〜51 の番号で表す。番号 ÷ 13 の商がマーク、余り＋1 が数字（1 = A、11 = J、12 = Q、13 = K）

export type Card = number;

// マークの並び（スペード・ハート・ダイヤ・クラブ）。赤と黒が交互になるようにしている
export const SUITS = ["spade", "heart", "diamond", "club"] as const;
export type Suit = (typeof SUITS)[number];

export const SUIT_SYMBOLS: Record<Suit, string> = { spade: "♠", heart: "♥", diamond: "♦", club: "♣" };
export const SUIT_NAMES: Record<Suit, string> = {
  spade: "スペード",
  heart: "ハート",
  diamond: "ダイヤ",
  club: "クラブ",
};

export const RANKS = 13;
export const DECK_SIZE = SUITS.length * RANKS;

export function suitIndexOf(card: Card): number {
  return Math.floor(card / RANKS);
}

export function suitOf(card: Card): Suit {
  return SUITS[suitIndexOf(card)];
}

export function rankOf(card: Card): number {
  return (card % RANKS) + 1;
}

export function cardOf(suitIndex: number, rank: number): Card {
  return suitIndex * RANKS + rank - 1;
}

export function isRedSuit(suitIndex: number): boolean {
  return suitIndex === 1 || suitIndex === 2;
}

export function isRed(card: Card): boolean {
  return isRedSuit(suitIndexOf(card));
}

export function rankLabel(rank: number): string {
  if (rank === 1) return "A";
  if (rank === 11) return "J";
  if (rank === 12) return "Q";
  if (rank === 13) return "K";
  return String(rank);
}

// 読み上げ用の名前（例: 「ハートの Q」）
export function cardName(card: Card): string {
  return `${SUIT_NAMES[suitOf(card)]}の${rankLabel(rankOf(card))}`;
}

// 52枚を切り混ぜた山（Fisher–Yates）
export function shuffledDeck(random: () => number = Math.random): Card[] {
  const deck = Array.from({ length: DECK_SIZE }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
