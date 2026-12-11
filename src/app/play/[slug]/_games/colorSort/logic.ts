// 色水わけのルール（React 非依存）。ビンは下から上への色の番号の配列。
// tap でビンを選んで注ぎ、step で時間を進める。どちらも起きたことを返す
import {
  CAPACITY,
  CLEAR_TIME,
  EMPTY_BOTTLES,
  MAX_COLORS,
  MOVE_BONUS,
  PAR_PER_COLOR,
  POUR_TIME,
  SOLVER_LIMIT,
  STAGE_POINTS,
  START_COLORS,
  TIME_DECAY,
  TIME_MIN_PER_COLOR,
  TIME_PER_COLOR,
  TIME_START,
} from "@/app/play/[slug]/_games/colorSort/constants";

export type Bottle = number[];

// 注いでいる最中の動き（表示用）
export type Pour = { from: number; to: number; color: number; amount: number; t: number };

export type SortPhase = "ready" | "playing" | "clear" | "over";

export type SortState = {
  phase: SortPhase;
  stage: number;
  colors: number;
  bottles: Bottle[];
  selected: number | null;
  moves: number;
  // 1手もどすための、前の盤面
  history: Bottle[][];
  timeLeft: number;
  score: number;
  // ステージを解いてから次のステージまでの残り時間
  clearTimer: number;
  pour: Pour | null;
};

export type SortEvent =
  | { type: "select"; index: number }
  | { type: "pour"; from: number; to: number; color: number; amount: number; completed: boolean }
  | { type: "invalid"; index: number }
  | { type: "undo" }
  | { type: "clear"; stage: number; points: number; bonus: number; time: number }
  | { type: "stage"; stage: number }
  | { type: "over" };

export function top(bottle: Bottle): number | undefined {
  return bottle[bottle.length - 1];
}

// 1色で満たされたビン
export function isComplete(bottle: Bottle): boolean {
  return bottle.length === CAPACITY && bottle.every((color) => color === bottle[0]);
}

export function isSolved(bottles: Bottle[]): boolean {
  return bottles.every((bottle) => bottle.length === 0 || isComplete(bottle));
}

// 上に続いている同じ色の数
function topRun(bottle: Bottle): number {
  const color = top(bottle);
  let count = 0;
  for (let i = bottle.length - 1; i >= 0 && bottle[i] === color; i--) count++;
  return count;
}

// from から to へ注げる量（注げなければ 0）。上の同じ色が、入るだけ移る
export function pourAmount(bottles: Bottle[], from: number, to: number): number {
  if (from === to) return 0;
  const source = bottles[from];
  const target = bottles[to];
  if (source.length === 0 || target.length >= CAPACITY) return 0;
  if (target.length > 0 && top(target) !== top(source)) return 0;
  // 1色そろったビンは動かさない。1色だけのビンを空のビンへ移すのも意味がない
  if (isComplete(source)) return 0;
  if (target.length === 0 && topRun(source) === source.length) return 0;
  return Math.min(topRun(source), CAPACITY - target.length);
}

function applyPour(bottles: Bottle[], from: number, to: number, amount: number): Bottle[] {
  const next = bottles.map((bottle) => bottle.slice());
  for (let i = 0; i < amount; i++) next[to].push(next[from].pop()!);
  return next;
}

function key(bottles: Bottle[]): string {
  // ビンの並びは関係ないので、並べかえてから比べる
  return bottles
    .map((bottle) => bottle.join(","))
    .sort()
    .join("|");
}

// 解けるか（深さ優先で調べる。調べる盤面が多すぎたら「解けない」とする）
export function solve(start: Bottle[]): number | null {
  const seen = new Set<string>();
  let path = 0;
  function dfs(bottles: Bottle[], depth: number): boolean {
    if (isSolved(bottles)) {
      path = depth;
      return true;
    }
    if (seen.size > SOLVER_LIMIT) return false;
    const k = key(bottles);
    if (seen.has(k)) return false;
    seen.add(k);
    // 1色そろう手・同じ色の上に注ぐ手を先に試す
    const moves: { from: number; to: number; amount: number; score: number }[] = [];
    for (let from = 0; from < bottles.length; from++) {
      for (let to = 0; to < bottles.length; to++) {
        const amount = pourAmount(bottles, from, to);
        if (amount === 0) continue;
        const target = bottles[to];
        const score = (target.length + amount === CAPACITY ? 4 : 0) + (target.length > 0 ? 2 : 0);
        moves.push({ from, to, amount, score });
      }
    }
    moves.sort((a, b) => b.score - a.score);
    for (const move of moves) {
      if (dfs(applyPour(bottles, move.from, move.to, move.amount), depth + 1)) return true;
    }
    return false;
  }
  return dfs(start, 0) ? path : null;
}

export function colorsOf(stage: number): number {
  return Math.min(MAX_COLORS, START_COLORS + stage - 1);
}

// ステージの問題を作る。色を混ぜて配り、必ず解けるものだけを使う
export function generate(stage: number, random: () => number = Math.random): Bottle[] {
  const colors = colorsOf(stage);
  for (;;) {
    const units: number[] = [];
    for (let color = 0; color < colors; color++) for (let i = 0; i < CAPACITY; i++) units.push(color);
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    const bottles: Bottle[] = [];
    for (let b = 0; b < colors; b++) bottles.push(units.slice(b * CAPACITY, (b + 1) * CAPACITY));
    for (let b = 0; b < EMPTY_BOTTLES; b++) bottles.push([]);
    // はじめから1色そろったビン・同じ色が3つ続くビンがあると簡単すぎるので作り直す
    if (bottles.some((bottle) => topRun(bottle) >= 3 || isComplete(bottle))) continue;
    if (solve(bottles) !== null) return bottles;
  }
}

export function createInitialState(random: () => number = Math.random): SortState {
  return {
    phase: "ready",
    stage: 1,
    colors: colorsOf(1),
    bottles: generate(1, random),
    selected: null,
    moves: 0,
    history: [],
    timeLeft: TIME_START,
    score: 0,
    clearTimer: 0,
    pour: null,
  };
}

export function start(state: SortState) {
  if (state.phase === "ready") state.phase = "playing";
}

export function step(state: SortState, dt: number, random: () => number = Math.random): SortEvent[] {
  const events: SortEvent[] = [];
  if (state.pour) {
    state.pour.t += dt / POUR_TIME;
    if (state.pour.t >= 1) state.pour = null;
  }
  if (state.phase === "playing") {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft === 0) {
      state.phase = "over";
      state.selected = null;
      events.push({ type: "over" });
    }
  } else if (state.phase === "clear") {
    state.clearTimer -= dt;
    if (state.clearTimer <= 0) {
      state.stage += 1;
      state.colors = colorsOf(state.stage);
      state.bottles = generate(state.stage, random);
      state.selected = null;
      state.moves = 0;
      state.history = [];
      state.pour = null;
      state.phase = "playing";
      events.push({ type: "stage", stage: state.stage });
    }
  }
  return events;
}

// ステージを解いたときにふえる時間（秒）
export function timeBonus(stage: number): number {
  const colors = colorsOf(stage);
  const lastNewColorStage = MAX_COLORS - START_COLORS + 1;
  const decay = Math.max(0, stage - lastNewColorStage) * TIME_DECAY;
  return Math.max(colors * TIME_MIN_PER_COLOR, colors * TIME_PER_COLOR - decay);
}

// 手数のめやすと、それより少なく解いたときのボーナス
export function moveBonus(colors: number, moves: number): number {
  return Math.max(0, colors * PAR_PER_COLOR - moves) * MOVE_BONUS;
}

// ビンをタップした
export function tap(state: SortState, index: number): SortEvent[] {
  if (state.phase !== "playing" || index < 0 || index >= state.bottles.length) return [];
  const bottles = state.bottles;
  if (state.selected === null) {
    if (bottles[index].length === 0 || isComplete(bottles[index])) return [{ type: "invalid", index }];
    state.selected = index;
    return [{ type: "select", index }];
  }
  const from = state.selected;
  if (from === index) {
    state.selected = null;
    return [];
  }
  const amount = pourAmount(bottles, from, index);
  if (amount === 0) {
    // 注げないビンを選んだら、そのビンを選び直す（選べないビンなら選ぶのをやめる）
    if (bottles[index].length > 0 && !isComplete(bottles[index])) {
      state.selected = index;
      return [{ type: "select", index }];
    }
    state.selected = null;
    return [{ type: "invalid", index }];
  }
  const color = top(bottles[from])!;
  state.history.push(bottles);
  state.bottles = applyPour(bottles, from, index, amount);
  state.moves += 1;
  state.selected = null;
  state.pour = { from, to: index, color, amount, t: 0 };
  const events: SortEvent[] = [
    { type: "pour", from, to: index, color, amount, completed: isComplete(state.bottles[index]) },
  ];
  if (isSolved(state.bottles)) {
    const points = STAGE_POINTS * state.stage;
    const bonus = moveBonus(state.colors, state.moves);
    const time = timeBonus(state.stage);
    state.score += points + bonus;
    state.timeLeft += time;
    state.phase = "clear";
    state.clearTimer = CLEAR_TIME;
    events.push({ type: "clear", stage: state.stage, points, bonus, time });
  }
  return events;
}

// 1手もどす（もどしても手数は1つ増える）
export function undo(state: SortState): SortEvent[] {
  if (state.phase !== "playing" || state.history.length === 0) return [];
  state.bottles = state.history.pop()!;
  state.moves += 1;
  state.selected = null;
  state.pour = null;
  return [{ type: "undo" }];
}

// どこにも注げない（詰んだ）か
export function isStuck(bottles: Bottle[]): boolean {
  for (let from = 0; from < bottles.length; from++) {
    for (let to = 0; to < bottles.length; to++) {
      if (pourAmount(bottles, from, to) > 0) return false;
    }
  }
  return !isSolved(bottles);
}

// ビンのない所を押したら、選ぶのをやめる
export function deselect(state: SortState) {
  if (state.phase === "playing" && !state.pour) state.selected = null;
}
