// ジュエルマッチ（マッチ3）のゲームロジック（React 非依存。乱数は引数で差し替えられる）

// 盤面のマス数（縦横）。見た目（GemView・JewelMatchGame）もこの値に合わせて変わる。
// スマホでも指でタップしやすい大きさ（1マス 35px 前後）を保てるよう、9 にしている
export const BOARD_SIZE = 9;
export const COLOR_COUNT = 6;
// レインボーはどの色ともそろわない
const RAINBOW_COLOR = -1;

// 消した宝石1つの点数。連鎖の段数を掛ける（2連鎖目は ×2）
export const GEM_POINTS = 10;
// 連鎖の段数の上限。補充の乱数が偏っても、連鎖が終わらなくならないようにする
const MAX_CHAIN = 50;

// 補充される宝石が特殊な宝石になる確率（フィーバー中はフック側でより高い値を渡す）と、そのうちレインボーになる割合
export const SPAWN_SPECIAL_RATE = 0.02;
const SPAWN_RAINBOW_SHARE = 0.1;

export type Special = "none" | "line" | "bomb" | "rainbow";
export type Gem = { id: number; color: number; special: Special };
export type Board = (Gem | null)[][];
export type Cell = { row: number; col: number };
export type PlacedGem = Cell & { gem: Gem };

// 効果の種類。特殊な宝石そのものの効果に加え、特殊な宝石どうしを入れ替えたときの強い効果がある
//   bigCross: ライン＋ボム（縦横3列ずつ） / bigBomb: ボム＋ボム（5×5）
export type Effect = "line" | "bomb" | "rainbow" | "bigCross" | "bigBomb";
export type ActivatedGem = PlacedGem & { effect: Effect };

// 特殊な宝石どうしを入れ替えたときの組み合わせ（演出で名前を出すため）
export type Combo = "line-line" | "line-bomb" | "bomb-bomb" | "rainbow-line" | "rainbow-bomb" | "rainbow-rainbow";

export type CascadeStep = {
  // 何段目の連鎖か（1始まり）
  chain: number;
  cleared: PlacedGem[];
  // そろえ方に応じて新しくできた特殊な宝石
  created: PlacedGem[];
  // 効果が発動したマス（演出用）
  activated: ActivatedGem[];
  gained: number;
  // 消して特殊な宝石を置いたあとの盤面
  afterClear: Board;
  // 落として上から補充したあとの盤面
  afterFall: Board;
  // 補充した宝石が何マス上から落ちてくるか（演出用。宝石 ID → マス数）
  spawnDrops: Record<number, number>;
};

export type SwapResult =
  | { valid: false; swapped: Board }
  | {
      valid: true;
      swapped: Board;
      steps: CascadeStep[];
      combo: Combo | null;
      // 動かせる手がなくなってシャッフルした場合の盤面
      reshuffled: Board | null;
      board: Board;
      nextId: number;
      gained: number;
    };

export type SwapOptions = {
  // 補充される宝石が特殊な宝石になる確率
  spawnSpecialRate?: number;
};

type Random = () => number;

const key = (cell: Cell) => `${cell.row}:${cell.col}`;
const inBounds = (cell: Cell) => cell.row >= 0 && cell.col >= 0 && cell.row < BOARD_SIZE && cell.col < BOARD_SIZE;

export function isAdjacent(a: Cell, b: Cell): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function allCells(): Cell[] {
  return Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => ({
    row: Math.floor(i / BOARD_SIZE),
    col: i % BOARD_SIZE,
  }));
}

// 宝石の ID を払い出す（描画時の key に使うため、同じ値を使い回さない）
class IdCounter {
  next: number;
  constructor(next: number) {
    this.next = next;
  }
  take(): number {
    return this.next++;
  }
}

// ---- そろった宝石の検出 ----

type Run = { cells: Cell[]; horizontal: boolean };
export type MatchGroup = { cells: Cell[]; runs: Run[]; color: number };

function colorAt(board: Board, cell: Cell): number | null {
  const gem = board[cell.row][cell.col];
  return gem && gem.color !== RAINBOW_COLOR ? gem.color : null;
}

function findRuns(board: Board): Run[] {
  const runs: Run[] = [];
  for (const horizontal of [true, false]) {
    for (let line = 0; line < BOARD_SIZE; line++) {
      let start = 0;
      for (let i = 1; i <= BOARD_SIZE; i++) {
        const cellAt = (n: number): Cell => (horizontal ? { row: line, col: n } : { row: n, col: line });
        const same =
          i < BOARD_SIZE &&
          colorAt(board, cellAt(i)) !== null &&
          colorAt(board, cellAt(i)) === colorAt(board, cellAt(start));
        if (!same) {
          if (i - start >= 3 && colorAt(board, cellAt(start)) !== null) {
            runs.push({ cells: Array.from({ length: i - start }, (_, k) => cellAt(start + k)), horizontal });
          }
          start = i;
        }
      }
    }
  }
  return runs;
}

// 同じマスを共有する並び（L字・T字）を1つのグループにまとめる
export function findGroups(board: Board): MatchGroup[] {
  const runs = findRuns(board);
  const groups: { runs: Run[]; keys: Set<string> }[] = [];
  for (const run of runs) {
    const runKeys = run.cells.map(key);
    const touching = groups.filter((g) => runKeys.some((k) => g.keys.has(k)));
    const merged = {
      runs: [run, ...touching.flatMap((g) => g.runs)],
      keys: new Set([...runKeys, ...touching.flatMap((g) => [...g.keys])]),
    };
    for (const g of touching) {
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(merged);
  }
  return groups.map((g) => {
    const cells = [...g.keys].map((k) => {
      const [row, col] = k.split(":").map(Number);
      return { row, col };
    });
    return { cells, runs: g.runs, color: colorAt(board, cells[0])! };
  });
}

// そろえ方で作られる特殊な宝石: 5つ以上一直線 → レインボー / L字・T字 → ボム / 4つ一直線 → ライン
function specialFor(group: MatchGroup): Special {
  const longest = Math.max(...group.runs.map((r) => r.cells.length));
  if (longest >= 5) return "rainbow";
  const both = group.runs.some((r) => r.horizontal) && group.runs.some((r) => !r.horizontal);
  if (both) return "bomb";
  if (longest === 4) return "line";
  return "none";
}

// 特殊な宝石を置くマス: 入れ替えたマスがグループにあればそこ、なければ交点や並びの中央
function specialCell(group: MatchGroup, preferred: Cell[]): Cell {
  const groupKeys = new Set(group.cells.map(key));
  const hit = preferred.find((c) => groupKeys.has(key(c)));
  if (hit) return hit;
  if (group.runs.length > 1) {
    const counts = new Map<string, number>();
    for (const run of group.runs) for (const c of run.cells) counts.set(key(c), (counts.get(key(c)) ?? 0) + 1);
    const cross = [...counts.entries()].find(([, n]) => n > 1);
    if (cross) {
      const [row, col] = cross[0].split(":").map(Number);
      return { row, col };
    }
  }
  const longest = group.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
  return longest.cells[Math.floor(longest.cells.length / 2)];
}

// ---- 盤面の生成 ----

function randomColor(random: Random): number {
  return Math.floor(random() * COLOR_COUNT);
}

// 補充される宝石。spawnSpecialRate の確率で特殊な宝石になる
function spawnGem(ids: IdCounter, random: Random, spawnSpecialRate: number): Gem {
  const color = randomColor(random);
  if (random() >= spawnSpecialRate) {
    return { id: ids.take(), color, special: "none" };
  }
  if (random() < SPAWN_RAINBOW_SHARE) {
    return { id: ids.take(), color: RAINBOW_COLOR, special: "rainbow" };
  }
  return { id: ids.take(), color, special: random() < 0.5 ? "line" : "bomb" };
}

// 最初からそろっている所がなく、動かせる手が1つ以上ある盤面を作る（特殊な宝石は置かない）
export function createBoard(ids: IdCounter, random: Random): Board {
  for (;;) {
    const board: Board = Array.from({ length: BOARD_SIZE }, () => Array<Gem | null>(BOARD_SIZE).fill(null));
    for (const { row, col } of allCells()) {
      let color = randomColor(random);
      for (let tries = 0; tries < 20; tries++) {
        const left = col >= 2 && board[row][col - 1]?.color === color && board[row][col - 2]?.color === color;
        const up = row >= 2 && board[row - 1][col]?.color === color && board[row - 2][col]?.color === color;
        if (!left && !up) break;
        color = randomColor(random);
      }
      board[row][col] = { id: ids.take(), color, special: "none" };
    }
    if (findGroups(board).length === 0 && hasMove(board)) {
      return board;
    }
  }
}

export function createInitialState(random: Random = Math.random): { board: Board; nextId: number } {
  const ids = new IdCounter(1);
  const board = createBoard(ids, random);
  return { board, nextId: ids.next };
}

// 動かせる手があるか。特殊な宝石は入れ替えるだけで発動できるので、1つでもあれば動かせる
export function hasMove(board: Board): boolean {
  if (board.some((row) => row.some((gem) => gem && gem.special !== "none"))) {
    return true;
  }
  for (const cell of allCells()) {
    for (const next of [
      { row: cell.row, col: cell.col + 1 },
      { row: cell.row + 1, col: cell.col },
    ]) {
      if (!inBounds(next)) continue;
      const swapped = swapCells(board, cell, next);
      if (findGroups(swapped).length > 0) return true;
    }
  }
  return false;
}

function swapCells(board: Board, a: Cell, b: Cell): Board {
  const next = cloneBoard(board);
  [next[a.row][a.col], next[b.row][b.col]] = [next[b.row][b.col], next[a.row][a.col]];
  return next;
}

// ---- 消去と連鎖 ----

// 効果が届くマス
function effectCells(board: Board, cell: Cell, effect: Effect): Cell[] {
  switch (effect) {
    case "line":
      return allCells().filter((c) => c.row === cell.row || c.col === cell.col);
    case "bomb":
      return allCells().filter((c) => Math.abs(c.row - cell.row) <= 1 && Math.abs(c.col - cell.col) <= 1);
    case "bigBomb":
      return allCells().filter((c) => Math.abs(c.row - cell.row) <= 2 && Math.abs(c.col - cell.col) <= 2);
    case "bigCross":
      return allCells().filter((c) => Math.abs(c.row - cell.row) <= 1 || Math.abs(c.col - cell.col) <= 1);
    case "rainbow": {
      // ほかの効果に巻き込まれたときは、盤面でいちばん多い色を消す
      const counts = new Map<number, number>();
      for (const c of allCells()) {
        const color = colorAt(board, c);
        if (color !== null) counts.set(color, (counts.get(color) ?? 0) + 1);
      }
      const color = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      return allCells().filter((c) => colorAt(board, c) === color);
    }
  }
}

// 発動のしかたの指定（入れ替えで発動したとき用）
type Activation = {
  // 最初の段で必ず消すマス
  forced: Cell[];
  // 消すが効果は発動しないマス（入れ替えで効果を使い終えた特殊な宝石）
  noActivate: Cell[];
  // そのマスの宝石の代わりに発動する効果（組み合わせの強い効果、レインボーで色を変えた宝石）
  overrides: Map<string, Effect>;
};

// 消すマスを、特殊な宝石の効果で広げる（効果で巻き込んだ特殊な宝石も発動する）
function expandClears(
  board: Board,
  initial: Cell[],
  protectedKeys: Set<string>,
  activation: Activation | null,
): { cleared: PlacedGem[]; activated: ActivatedGem[] } {
  const noActivateKeys = new Set((activation?.noActivate ?? []).map(key));
  const clearKeys = new Set<string>();
  const cleared: PlacedGem[] = [];
  const activated: ActivatedGem[] = [];
  const queue = [...initial];
  while (queue.length > 0) {
    const cell = queue.shift()!;
    const k = key(cell);
    const gem = board[cell.row][cell.col];
    if (!gem || clearKeys.has(k) || protectedKeys.has(k)) continue;
    clearKeys.add(k);
    cleared.push({ ...cell, gem });
    const effect = activation?.overrides.get(k) ?? (gem.special !== "none" ? gem.special : null);
    if (effect && !noActivateKeys.has(k)) {
      activated.push({ ...cell, gem, effect });
      queue.push(...effectCells(board, cell, effect));
    }
  }
  return { cleared, activated };
}

// 空いたマスへ上の宝石を落とし、上から新しい宝石を補充する
function applyGravity(
  board: Board,
  ids: IdCounter,
  random: Random,
  spawnSpecialRate: number,
): { board: Board; spawnDrops: Record<number, number> } {
  const next = cloneBoard(board);
  const spawnDrops: Record<number, number> = {};
  for (let col = 0; col < BOARD_SIZE; col++) {
    const gems = next.map((row) => row[col]).filter((gem): gem is Gem => gem !== null);
    const missing = BOARD_SIZE - gems.length;
    const spawned = Array.from({ length: missing }, () => spawnGem(ids, random, spawnSpecialRate));
    for (const gem of spawned) spawnDrops[gem.id] = missing;
    const column = [...spawned, ...gems];
    for (let row = 0; row < BOARD_SIZE; row++) next[row][col] = column[row];
  }
  return { board: next, spawnDrops };
}

// そろった所を消し、落として補充し、またそろえば連鎖する。activation は最初の段だけに効く（入れ替えでの発動）
function resolveCascades(
  start: Board,
  ids: IdCounter,
  random: Random,
  preferred: Cell[],
  activation: Activation | null,
  spawnSpecialRate: number,
): { board: Board; steps: CascadeStep[] } {
  let board = start;
  const steps: CascadeStep[] = [];
  for (let chain = 1; chain <= MAX_CHAIN; chain++) {
    const groups = findGroups(board);
    const first = chain === 1 ? activation : null;
    if (groups.length === 0 && !first) break;

    const created: PlacedGem[] = [];
    for (const group of groups) {
      const special = specialFor(group);
      if (special === "none") continue;
      const cell = specialCell(group, chain === 1 ? preferred : []);
      created.push({
        ...cell,
        gem: { id: ids.take(), color: special === "rainbow" ? RAINBOW_COLOR : group.color, special },
      });
    }
    const protectedKeys = new Set(created.map(key));
    const initial = [...(first?.forced ?? []), ...groups.flatMap((g) => g.cells)];
    const { cleared, activated } = expandClears(board, initial, protectedKeys, first);
    // 特殊な宝石を作ったマスにもともとあった宝石も、消えた扱いにする
    for (const c of created) {
      const gem = board[c.row][c.col];
      if (gem && !cleared.some((x) => x.gem.id === gem.id)) cleared.push({ ...c, gem });
    }

    const afterClear = cloneBoard(board);
    for (const c of cleared) afterClear[c.row][c.col] = null;
    for (const c of created) afterClear[c.row][c.col] = c.gem;
    const fallen = applyGravity(afterClear, ids, random, spawnSpecialRate);

    steps.push({
      chain,
      cleared,
      created,
      activated,
      gained: cleared.length * GEM_POINTS * chain,
      afterClear,
      afterFall: fallen.board,
      spawnDrops: fallen.spawnDrops,
    });
    board = fallen.board;
  }
  return { board, steps };
}

// 入れ替えで特殊な宝石を発動させる場合の指定。特殊な宝石が関わらなければ null。
// 入れ替えたあと、a の宝石は b に、b の宝石は a にいる
function swapActivation(
  board: Board,
  swapped: Board,
  a: Cell,
  b: Cell,
): { activation: Activation; combo: Combo | null } | null {
  const gemA = board[a.row][a.col]!;
  const gemB = board[b.row][b.col]!;
  const specialA = gemA.special !== "none";
  const specialB = gemB.special !== "none";
  if (!specialA && !specialB) return null;

  const colorCells = (color: number) => allCells().filter((c) => swapped[c.row][c.col]?.color === color);

  // 特殊な宝石が1つだけ: その宝石を入れ替えた先で発動する（レインボーは相手の色をすべて消す）
  if (specialA !== specialB) {
    const cell = specialA ? b : a;
    const gem = specialA ? gemA : gemB;
    const other = specialA ? gemB : gemA;
    if (gem.special === "rainbow") {
      return {
        activation: { forced: [cell, ...colorCells(other.color)], noActivate: [cell], overrides: new Map() },
        combo: null,
      };
    }
    return { activation: { forced: [cell], noActivate: [], overrides: new Map() }, combo: null };
  }

  // 特殊な宝石どうし: 組み合わせの強い効果
  const kinds = [gemA.special, gemB.special].sort().join("-");
  if (kinds === "rainbow-rainbow") {
    return { activation: { forced: allCells(), noActivate: [a, b], overrides: new Map() }, combo: "rainbow-rainbow" };
  }
  if (gemA.special === "rainbow" || gemB.special === "rainbow") {
    // レインボー＋ライン（ボム）: 相手と同じ色の宝石がすべてライン（ボム）になって発動する
    const rainbowCell = gemA.special === "rainbow" ? b : a;
    const other = gemA.special === "rainbow" ? gemB : gemA;
    const cells = colorCells(other.color);
    const overrides = new Map(cells.map((c) => [key(c), other.special as Effect]));
    return {
      activation: { forced: [rainbowCell, ...cells], noActivate: [rainbowCell], overrides },
      combo: other.special === "line" ? "rainbow-line" : "rainbow-bomb",
    };
  }
  if (kinds === "line-line") {
    // 2つの十字
    return { activation: { forced: [a, b], noActivate: [], overrides: new Map() }, combo: "line-line" };
  }
  // ライン＋ボム → 太い十字 / ボム＋ボム → 5×5。入れ替えた先（b）を中心に発動する
  const effect: Effect = kinds === "bomb-bomb" ? "bigBomb" : "bigCross";
  return {
    activation: { forced: [b], noActivate: [a], overrides: new Map([[key(b), effect]]) },
    combo: kinds === "bomb-bomb" ? "bomb-bomb" : "line-bomb",
  };
}

// 隣り合う2つの宝石を入れ替える。そろわず、特殊な宝石も関わらなければ valid: false（盤面は元のまま）
export function trySwap(
  board: Board,
  nextId: number,
  a: Cell,
  b: Cell,
  random: Random = Math.random,
  { spawnSpecialRate = SPAWN_SPECIAL_RATE }: SwapOptions = {},
): SwapResult {
  if (!inBounds(a) || !inBounds(b) || !isAdjacent(a, b) || !board[a.row][a.col] || !board[b.row][b.col]) {
    return { valid: false, swapped: board };
  }
  const swapped = swapCells(board, a, b);
  const special = swapActivation(board, swapped, a, b);
  if (!special && findGroups(swapped).length === 0) {
    return { valid: false, swapped };
  }

  const ids = new IdCounter(nextId);
  const { board: resolved, steps } = resolveCascades(
    swapped,
    ids,
    random,
    [a, b],
    special?.activation ?? null,
    spawnSpecialRate,
  );
  let reshuffled: Board | null = null;
  let final = resolved;
  if (!hasMove(resolved)) {
    reshuffled = createBoard(ids, random);
    final = reshuffled;
  }
  return {
    valid: true,
    swapped,
    steps,
    combo: special?.combo ?? null,
    reshuffled,
    board: final,
    nextId: ids.next,
    gained: steps.reduce((sum, s) => sum + s.gained, 0),
  };
}
