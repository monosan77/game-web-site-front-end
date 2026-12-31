// スピードのルール（React に依存しない）
import { type Card, RANKS, isRed, rankOf, shuffledDeck } from "@/app/play/[slug]/_games/playingCards";
import {
  BONUS_SECONDS,
  HAND_SIZE,
  POINTS_PER_LEFT,
  POINTS_PER_SECOND,
  POINTS_WIN,
  SMART_FROM,
  STAGES,
  THINK_SPREAD,
  WAITED_THINK_MS,
} from "@/app/play/[slug]/_games/speed/constants";

export type Side = "player" | "rival";
// hand は位置を保つため、空いたところを null にする。stock・piles は最後の要素がいちばん上
export type SideCards = { stock: Card[]; hand: (Card | null)[] };
export type Table = { player: SideCards; rival: SideCards; piles: [Card[], Card[]] };
export type Move = { slot: number; pile: number };

export const topOf = (pile: Card[]): Card | undefined => pile[pile.length - 1];

// 数字が1つ違いなら出せる。K と A もつながる
export function isNext(card: Card, top: Card | undefined): boolean {
  if (top === undefined) return false;
  const gap = Math.abs(rankOf(card) - rankOf(top));
  return gap === 1 || gap === RANKS - 1;
}

// 赤（ハート・ダイヤ）が自分、黒（スペード・クラブ）が相手。どちらも同じ数字を2枚ずつ持つので、札の強さに差がない
export function deal(random: () => number = Math.random): Table {
  const deck = shuffledDeck(random);
  const side = (cards: Card[]): SideCards => ({ hand: cards.slice(0, HAND_SIZE), stock: cards.slice(HAND_SIZE) });
  return { player: side(deck.filter(isRed)), rival: side(deck.filter((card) => !isRed(card))), piles: [[], []] };
}

export function remaining({ stock, hand }: SideCards): number {
  return stock.length + hand.filter((card) => card !== null).length;
}

export function movesOf(table: Table, side: Side): Move[] {
  return table[side].hand.flatMap((card, slot) =>
    card === null ? [] : table.piles.flatMap((pile, i) => (isNext(card, topOf(pile)) ? [{ slot, pile: i }] : [])),
  );
}

// 札を1枚出し、空いたところに手持ちの山から補充する
export function play(table: Table, side: Side, { slot, pile }: Move): Table {
  const { stock, hand } = table[side];
  const card = hand[slot];
  if (card === null) return table;
  const piles: Table["piles"] = [table.piles[0], table.piles[1]];
  piles[pile] = [...piles[pile], card];
  const nextHand = [...hand];
  nextHand[slot] = stock.length > 0 ? stock[stock.length - 1] : null;
  return { ...table, piles, [side]: { stock: stock.slice(0, -1), hand: nextHand } };
}

// 「せーの」で台札を1枚ずつめくる。左は相手、右は自分の山から。
// 山がなくなっていたら、台札の下にうもれた札から1枚を上に出す（手札は減らさず、最後は自分で出し切って勝つ）
export function flip(table: Table, random: () => number = Math.random): Table {
  const next: Table = { ...table, piles: [table.piles[0], table.piles[1]] };
  (["rival", "player"] as const).forEach((side, i) => {
    const { stock, hand } = next[side];
    if (stock.length > 0) {
      next.piles[i] = [...next.piles[i], stock[stock.length - 1]];
      next[side] = { stock: stock.slice(0, -1), hand };
    } else if (next.piles[i].length > 1) {
      const pile = [...next.piles[i]];
      const [card] = pile.splice(Math.floor(random() * (pile.length - 1)), 1);
      next.piles[i] = [...pile, card];
    }
  });
  return next;
}

// 出したあとに、続けて出せる手の数
const followUps = (table: Table, side: Side, move: Move) => movesOf(play(table, side, move), side).length;

const bestOf = (table: Table, side: Side, moves: Move[]): Move | null =>
  moves.reduce<{ move: Move; score: number } | null>((best, move) => {
    const score = followUps(table, side, move);
    return best === null || score > best.score ? { move, score } : best;
  }, null)?.move ?? null;

// 押した札を出す台札を選ぶ。両方に出せるときは、次も続けて出しやすいほう
export function moveForSlot(table: Table, slot: number): Move | null {
  return bestOf(
    table,
    "player",
    movesOf(table, "player").filter((move) => move.slot === slot),
  );
}

export function rivalMove(table: Table, stage: number, random: () => number = Math.random): Move | null {
  const moves = movesOf(table, "rival");
  if (moves.length === 0) return null;
  return stage >= SMART_FROM ? bestOf(table, "rival", moves) : moves[Math.floor(random() * moves.length)];
}

export function thinkTime(stage: number, random: () => number = Math.random): number {
  const [min, max] = THINK_SPREAD;
  return STAGES[stage].thinkMs * (min + (max - min) * random());
}

// 相手の考える時間が減る速さ。自分が出せずに待っている間は、遅い相手ほど速く減らす
export const thinkRate = (stage: number, playerStuck: boolean) =>
  playerStuck ? Math.max(1, STAGES[stage].thinkMs / WAITED_THINK_MS) : 1;

export type WinBonus = { left: number; seconds: number; total: number };

// 勝ったときのボーナス。相手に多く残して、早く勝つほど高い
export function winBonus(stage: number, left: number, elapsedMs: number): WinBonus {
  const seconds = Math.max(0, BONUS_SECONDS - Math.floor(elapsedMs / 1000));
  const total = (POINTS_WIN + POINTS_PER_LEFT * left + POINTS_PER_SECOND * seconds) * (stage + 1);
  return { left, seconds, total };
}
