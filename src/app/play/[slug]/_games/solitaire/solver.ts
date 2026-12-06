// 配りが解けるかを調べる探索と、「意味のある手」が残っているかの判定。
// 山札は1枚ずつ何回でもめくれるので、山札とめくった札のカードは「いつでも取り出せるカードの集まり」として扱う
import { type Card, RANKS, isRed, rankOf, suitIndexOf } from "@/app/play/[slug]/_games/playingCards";

type SolverColumn = { down: Card[]; up: Card[] };
type SolverState = { cols: SolverColumn[]; found: number[]; talon: Card[] };

// logic.ts の Board のうち、探索に使う部分
type BoardLike = {
  tableau: SolverColumn[];
  foundations: number[];
  stock: Card[];
  waste: Card[];
};

function stackable(card: Card, column: SolverColumn): boolean {
  const top = column.up[column.up.length - 1];
  if (top === undefined) {
    return column.down.length === 0 && rankOf(card) === RANKS;
  }
  return isRed(card) !== isRed(top) && rankOf(card) === rankOf(top) - 1;
}

function foundable(card: Card, found: number[]): boolean {
  return found[suitIndexOf(card)] === rankOf(card) - 1;
}

// 組札に置いても損をしないカード（そのカードの上に重ねたい、色違いで1つ小さいカードが、もう組札にある）
function safeToFound(card: Card, found: number[]): boolean {
  const rank = rankOf(card);
  if (rank <= 2) return true;
  const red = isRed(card);
  return found.every((count, suit) => (suit === 1 || suit === 2) === red || count >= rank - 1);
}

function fromBoard(board: BoardLike): SolverState {
  return {
    cols: board.tableau.map((column) => ({ down: column.down, up: column.up })),
    found: [...board.foundations],
    talon: [...board.stock, ...board.waste],
  };
}

function withColumn(cols: SolverColumn[], index: number, column: SolverColumn): SolverColumn[] {
  const next = [...cols];
  next[index] = column;
  return next;
}

// 列から上のカードを取り除く（裏のカードが一番上になったら表にする）
function removeFrom(column: SolverColumn, index: number): SolverColumn {
  const up = column.up.slice(0, index);
  if (up.length === 0 && column.down.length > 0) {
    return { down: column.down.slice(0, -1), up: [column.down[column.down.length - 1]] };
  }
  return { down: column.down, up };
}

function found(state: SolverState, card: Card): number[] {
  const next = [...state.found];
  next[suitIndexOf(card)] += 1;
  return next;
}

// 損をしない組札への移動をできるだけ行う
function applySafe(state: SolverState): SolverState {
  let current = state;
  let moved = true;
  while (moved) {
    moved = false;
    for (let col = 0; col < current.cols.length; col++) {
      const column = current.cols[col];
      const top = column.up[column.up.length - 1];
      if (top !== undefined && foundable(top, current.found) && safeToFound(top, current.found)) {
        current = {
          ...current,
          cols: withColumn(current.cols, col, removeFrom(column, column.up.length - 1)),
          found: found(current, top),
        };
        moved = true;
      }
    }
    for (const card of current.talon) {
      if (foundable(card, current.found) && safeToFound(card, current.found)) {
        current = { ...current, talon: current.talon.filter((c) => c !== card), found: found(current, card) };
        moved = true;
        break;
      }
    }
  }
  return current;
}

// 空いた列を作ると使い道のある K（裏のカードの上・列の途中・山札にある K）があるか
function kingWaiting(state: SolverState): boolean {
  if (state.talon.some((card) => rankOf(card) === RANKS)) return true;
  return state.cols.some((column) =>
    column.up.some((card, i) => rankOf(card) === RANKS && (i > 0 || column.down.length > 0)),
  );
}

// 意味のある手を打った後の盤面（良さそうな順）。同じ場所を行き来するだけの手は含めない
function successors(state: SolverState): SolverState[] {
  const result: SolverState[] = [];
  const { cols, talon } = state;
  const firstEmpty = cols.findIndex((column) => column.up.length === 0 && column.down.length === 0);

  // 場札の一番上 → 組札
  cols.forEach((column, col) => {
    const top = column.up[column.up.length - 1];
    if (top !== undefined && foundable(top, state.found)) {
      result.push({
        ...state,
        cols: withColumn(cols, col, removeFrom(column, column.up.length - 1)),
        found: found(state, top),
      });
    }
  });

  // 場札 → 場札（裏のカードが多い列を表にする手を先に）
  const tableauMoves: { state: SolverState; priority: number }[] = [];
  cols.forEach((column, from) => {
    column.up.forEach((card, index) => {
      const reveals = index === 0 && column.down.length > 0;
      const freesColumn = index === 0 && column.down.length === 0;
      const exposesFoundable = index > 0 && foundable(column.up[index - 1], state.found);
      if (!reveals && !exposesFoundable && !(freesColumn && kingWaiting(state))) return;
      cols.forEach((dest, to) => {
        if (to === from || !stackable(card, dest)) return;
        const empty = dest.up.length === 0;
        if (empty && (to !== firstEmpty || freesColumn)) return;
        let next = withColumn(cols, from, removeFrom(column, index));
        next = withColumn(next, to, { down: dest.down, up: [...dest.up, ...column.up.slice(index)] });
        tableauMoves.push({ state: { ...state, cols: next }, priority: reveals ? column.down.length + 10 : 0 });
      });
    });
  });
  tableauMoves.sort((a, b) => b.priority - a.priority);
  result.push(...tableauMoves.map((move) => move.state));

  // 山札 → 場札
  talon.forEach((card) => {
    cols.forEach((dest, to) => {
      if (!stackable(card, dest)) return;
      if (dest.up.length === 0 && to !== firstEmpty) return;
      result.push({
        ...state,
        cols: withColumn(cols, to, { down: dest.down, up: [...dest.up, card] }),
        talon: talon.filter((c) => c !== card),
      });
    });
  });

  // 山札 → 組札（損をしない移動は applySafe で済んでいる）
  talon.forEach((card) => {
    if (foundable(card, state.found)) {
      result.push({ ...state, talon: talon.filter((c) => c !== card), found: found(state, card) });
    }
  });

  return result;
}

function solved(state: SolverState): boolean {
  return state.cols.every((column) => column.down.length === 0);
}

function stateKey(state: SolverState): string {
  const cols = state.cols.map((column) => `${column.down.length}:${column.up.join(",")}`).sort();
  return `${state.found.join(",")}|${cols.join("/")}|${[...state.talon].sort((a, b) => a - b).join(",")}`;
}

// 解ける: true / 解けない: false / 上限までに分からなかった: null
export function solve(board: BoardLike, nodeLimit: number): boolean | null {
  const visited = new Set<string>();
  const stack: SolverState[] = [applySafe(fromBoard(board))];
  let nodes = 0;
  while (stack.length > 0) {
    const state = stack.pop()!;
    if (solved(state)) return true;
    const key = stateKey(state);
    if (visited.has(key)) continue;
    visited.add(key);
    nodes += 1;
    if (nodes > nodeLimit) return null;
    const next = successors(state).map(applySafe);
    for (let i = next.length - 1; i >= 0; i--) {
      stack.push(next[i]);
    }
  }
  return false;
}

// 意味のある手が残っているか（ないときは「戻すか終了」の案内を出す）。
// 組札から場札へ戻す手は数えないので、まれに手があっても false になる
export function hasUsefulMove(board: BoardLike): boolean {
  const state = fromBoard(board);
  if (solved(state)) return true;
  if (state.talon.some((card) => foundable(card, state.found))) return true;
  return successors(state).length > 0;
}
