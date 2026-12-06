// クロンダイク（山札は1枚ずつめくる・何回でもめくり直せる）のルール。React 非依存の純粋関数
import {
  type Card,
  RANKS,
  SUITS,
  isRed,
  rankOf,
  shuffledDeck,
  suitIndexOf,
} from "@/app/play/[slug]/_games/playingCards";
import {
  CLEAR_BONUS,
  DEAL_ATTEMPTS,
  FLIP_POINTS,
  FOUNDATION_POINTS,
  SOLVER_NODE_LIMIT,
  TIME_BONUS_PER_SECOND,
} from "@/app/play/[slug]/_games/solitaire/constants";
import { solve } from "@/app/play/[slug]/_games/solitaire/solver";

export const COLUMNS = 7;

// 場札の1列。down は裏のカード、up は表のカード（どちらも末尾が上）
export type Column = { down: Card[]; up: Card[] };

export type Board = {
  tableau: Column[];
  // マス（スペード・ハート・ダイヤ・クラブ）ごとに組札に積んだ枚数（= 一番上のカードの数字）
  foundations: number[];
  // 山札（末尾が一番上。裏向き）
  stock: Card[];
  // めくった札（末尾が一番上。表向き）
  waste: Card[];
  // 組札に置いて点をもらったカード
  scored: boolean[];
  // この配りで稼いだ点（クリアのボーナスを除く）
  points: number;
};

// 動かすカードの場所。tableau の index は、その列の表のカード（up）の何枚目からか
export type Source =
  { kind: "waste" } | { kind: "tableau"; col: number; index: number } | { kind: "foundation"; suit: number };

export type Target = { kind: "tableau"; col: number } | { kind: "foundation" };

export type MoveResult = {
  board: Board;
  gained: number;
  // 表になったカード
  flipped: Card | null;
  // 組札に置いたカード
  founded: Card | null;
};

export function dealBoard(deck: Card[]): Board {
  const tableau: Column[] = [];
  let next = 0;
  for (let col = 0; col < COLUMNS; col++) {
    const down = deck.slice(next, next + col);
    next += col;
    tableau.push({ down, up: [deck[next]] });
    next += 1;
  }
  return {
    tableau,
    foundations: SUITS.map(() => 0),
    stock: deck.slice(next),
    waste: [],
    scored: deck.map(() => false),
    points: 0,
  };
}

// 解けると確かめられた配り。確かめられなかったら配り直す（上限まで試してもだめなら最後の配りを使う）
export function createDeal(random: () => number = Math.random, nodeLimit = SOLVER_NODE_LIMIT): Board {
  let board = dealBoard(shuffledDeck(random));
  for (let attempt = 0; attempt < DEAL_ATTEMPTS; attempt++) {
    if (solve(board, nodeLimit) === true) {
      return board;
    }
    board = dealBoard(shuffledDeck(random));
  }
  return board;
}

export function canStack(card: Card, column: Column): boolean {
  const top = column.up.at(-1);
  if (top === undefined) {
    return column.down.length === 0 && rankOf(card) === RANKS;
  }
  return isRed(card) !== isRed(top) && rankOf(card) === rankOf(top) - 1;
}

export function canFound(card: Card, foundations: number[]): boolean {
  return foundations[suitIndexOf(card)] === rankOf(card) - 1;
}

export function movingCards(board: Board, source: Source): Card[] {
  if (source.kind === "waste") {
    return board.waste.length > 0 ? [board.waste[board.waste.length - 1]] : [];
  }
  if (source.kind === "foundation") {
    const count = board.foundations[source.suit];
    return count > 0 ? [source.suit * RANKS + count - 1] : [];
  }
  const column = board.tableau[source.col];
  if (!column || source.index < 0 || source.index >= column.up.length) {
    return [];
  }
  return column.up.slice(source.index);
}

export function moveCards(board: Board, source: Source, target: Target): MoveResult | null {
  const cards = movingCards(board, source);
  if (cards.length === 0) {
    return null;
  }
  if (target.kind === "foundation") {
    if (source.kind === "foundation" || cards.length !== 1 || !canFound(cards[0], board.foundations)) {
      return null;
    }
  } else {
    if (source.kind === "tableau" && source.col === target.col) {
      return null;
    }
    if (!canStack(cards[0], board.tableau[target.col])) {
      return null;
    }
  }

  const tableau = [...board.tableau];
  const foundations = [...board.foundations];
  let { waste, scored, points } = board;
  let gained = 0;
  let flipped: Card | null = null;

  if (source.kind === "waste") {
    waste = waste.slice(0, -1);
  } else if (source.kind === "foundation") {
    foundations[source.suit] -= 1;
  } else {
    const column = tableau[source.col];
    let up = column.up.slice(0, source.index);
    let down = column.down;
    if (up.length === 0 && down.length > 0) {
      flipped = down[down.length - 1];
      up = [flipped];
      down = down.slice(0, -1);
      gained += FLIP_POINTS;
    }
    tableau[source.col] = { down, up };
  }

  let founded: Card | null = null;
  if (target.kind === "foundation") {
    const card = cards[0];
    foundations[suitIndexOf(card)] += 1;
    founded = card;
    if (!scored[card]) {
      scored = [...scored];
      scored[card] = true;
      gained += FOUNDATION_POINTS;
    }
  } else {
    const column = tableau[target.col];
    tableau[target.col] = { down: column.down, up: [...column.up, ...cards] };
  }

  points += gained;
  return { board: { ...board, tableau, foundations, waste, scored, points }, gained, flipped, founded };
}

// 山札を1枚めくる。山札がなければ、めくった札を裏返して山札に戻す。どちらもなければ null
export function draw(board: Board): { board: Board; recycled: boolean } | null {
  if (board.stock.length > 0) {
    const card = board.stock[board.stock.length - 1];
    return { board: { ...board, stock: board.stock.slice(0, -1), waste: [...board.waste, card] }, recycled: false };
  }
  if (board.waste.length > 0) {
    return { board: { ...board, stock: [...board.waste].reverse(), waste: [] }, recycled: true };
  }
  return null;
}

// タップしたときに動かす先。組札に置けるなら組札、次に表のカードのある列、最後に空いた列
export function autoTarget(board: Board, source: Source): Target | null {
  const cards = movingCards(board, source);
  if (cards.length === 0) {
    return null;
  }
  if (source.kind !== "foundation" && cards.length === 1 && canFound(cards[0], board.foundations)) {
    return { kind: "foundation" };
  }
  const fromCol = source.kind === "tableau" ? source.col : -1;
  // 列の全部を空いた列へ動かしても意味がない
  const wholeColumn = source.kind === "tableau" && source.index === 0 && board.tableau[source.col].down.length === 0;
  const order = Array.from({ length: COLUMNS }, (_, i) => (Math.max(fromCol, 0) + 1 + i) % COLUMNS);
  const filled = order.filter((col) => col !== fromCol && board.tableau[col].up.length > 0);
  const empty = order.filter((col) => col !== fromCol && board.tableau[col].up.length === 0);
  for (const col of filled) {
    if (canStack(cards[0], board.tableau[col])) {
      return { kind: "tableau", col };
    }
  }
  if (!wholeColumn) {
    for (const col of empty) {
      if (canStack(cards[0], board.tableau[col])) {
        return { kind: "tableau", col };
      }
    }
  }
  return null;
}

export function isCleared(board: Board): boolean {
  return board.foundations.every((count) => count === RANKS);
}

// 裏のカードがなくなったら、あとは必ず組札に片付けられる（数字のいちばん小さいカードは、いつも一番上か山札にある）
export function allRevealed(board: Board): boolean {
  return board.tableau.every((column) => column.down.length === 0);
}

// 自動で片付けるときの1手。場札の一番上・めくった札・山札から、組札に置けるいちばん小さい数字のカードを置く
export function autoCompleteStep(board: Board): MoveResult | null {
  let best: { card: Card; place: "tableau" | "waste" | "stock"; col: number } | null = null;
  const consider = (card: Card | undefined, place: "tableau" | "waste" | "stock", col = -1) => {
    if (card === undefined || !canFound(card, board.foundations)) return;
    if (!best || rankOf(card) < rankOf(best.card)) best = { card, place, col };
  };
  board.tableau.forEach((column, col) => consider(column.up.at(-1), "tableau", col));
  board.waste.forEach((card) => consider(card, "waste"));
  board.stock.forEach((card) => consider(card, "stock"));
  const found = best as { card: Card; place: "tableau" | "waste" | "stock"; col: number } | null;
  if (!found) {
    return null;
  }
  if (found.place === "tableau") {
    return moveCards(
      board,
      { kind: "tableau", col: found.col, index: board.tableau[found.col].up.length - 1 },
      {
        kind: "foundation",
      },
    );
  }
  // 山札・めくった札のカードは、めくったものとして直接組札へ
  const without = (cards: Card[]) => cards.filter((card) => card !== found.card);
  const lifted: Board = {
    ...board,
    stock: without(board.stock),
    waste: [...without(board.waste), found.card],
  };
  return moveCards(lifted, { kind: "waste" }, { kind: "foundation" });
}

export function clearBonus(): number {
  return CLEAR_BONUS;
}

export function timeBonus(remainingMs: number): number {
  return Math.max(0, Math.ceil(remainingMs / 1000)) * TIME_BONUS_PER_SECOND;
}
