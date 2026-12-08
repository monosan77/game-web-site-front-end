// バブルシューターのルール（React 非依存）。座標は論理座標。
// 乱数は状態の種（seed）から進め、同じ種なら同じ流れになる（テスト・シミュレーションのため）
import {
  CLEAR_BONUS_MAX,
  CLEAR_BONUS_MIN,
  CLEAR_BONUS_PER_SHOT,
  CLEAR_WAIT,
  DEAD_ROW,
  DROP_POINTS,
  FIELD_WIDTH,
  GRID_ROWS,
  HIT_DISTANCE,
  MATCH_COUNT,
  MIN_ANGLE,
  POP_POINTS,
  RADIUS,
  ROW_HEIGHT,
  SHOOTER_X,
  SHOOTER_Y,
  SHOT_SPEED,
  STEP,
} from "@/app/play/[slug]/_games/bubbleShooter/constants";
import {
  COLOR_LETTERS,
  STAGES,
  colorCountOf,
  missLimitOf,
  randomRowsOf,
  rowLength,
} from "@/app/play/[slug]/_games/bubbleShooter/stages";

// マスごとの色（0 始まりの色の番号。null は空き）。grid[段][列]
export type Grid = (number | null)[][];

export type Cell = { row: number; col: number };

export type Shot = { x: number; y: number; vx: number; vy: number; color: number };

export type BubblePhase = "aiming" | "flying" | "clear" | "over";

export type BubbleState = {
  stage: number;
  grid: Grid;
  // 天井が下がった段数
  ceiling: number;
  // この面で撃つ玉に出てくる色の数
  colorCount: number;
  // 撃つ玉と、その次の玉
  current: number;
  next: number;
  // 撃つ向き（ラジアン。右が 0、真上が π/2）
  angle: number;
  shot: Shot | null;
  // 天井が下がってから、消せなかった回数と、下がるまでの回数
  misses: number;
  missLimit: number;
  // この面で撃った回数
  shots: number;
  score: number;
  phase: BubblePhase;
  // 面が始まってから・クリアしてからの時間（秒）
  stageTime: number;
  clearTime: number;
  seed: number;
};

export type PlacedBubble = { x: number; y: number; color: number };

export type BubbleEvent =
  | { type: "shoot" }
  | { type: "bounce" }
  | { type: "stick"; x: number; y: number }
  | { type: "pop"; bubbles: PlacedBubble[]; points: number }
  | { type: "drop"; bubbles: PlacedBubble[]; points: number }
  | { type: "ceiling" }
  | { type: "clear"; bonus: number; x: number; y: number }
  | { type: "stage"; stage: number }
  | { type: "over" };

// ---- 乱数（mulberry32） ----

function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- 盤面の座標 ----

export function cellX(row: number, col: number): number {
  return RADIUS + RADIUS * 2 * col + (row % 2 === 1 ? RADIUS : 0);
}

// 天井の下の端の y
export function ceilingY(ceiling: number): number {
  return ceiling * ROW_HEIGHT;
}

export function cellY(row: number, ceiling: number): number {
  return ceilingY(ceiling) + RADIUS + row * ROW_HEIGHT;
}

// 下の線の y。天井から DEAD_ROW 段（0〜DEAD_ROW - 1 段目）の玉の下の端。これより下の段に玉がかかったら終わり
export const DEAD_LINE_Y = RADIUS + (DEAD_ROW - 1) * ROW_HEIGHT + RADIUS;

export function inGrid(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < rowLength(row);
}

// 六角形に並べたときの、となりのマス（最大6つ）
export function neighbors(row: number, col: number): Cell[] {
  const shift = row % 2 === 0 ? -1 : 0;
  const candidates: Cell[] = [
    { row, col: col - 1 },
    { row, col: col + 1 },
    { row: row - 1, col: col + shift },
    { row: row - 1, col: col + shift + 1 },
    { row: row + 1, col: col + shift },
    { row: row + 1, col: col + shift + 1 },
  ];
  return candidates.filter((cell) => inGrid(cell.row, cell.col));
}

export function emptyGrid(): Grid {
  return Array.from({ length: GRID_ROWS }, (_, row) => Array.from({ length: rowLength(row) }, () => null));
}

export function parseRows(rows: string[]): Grid {
  const grid = emptyGrid();
  rows.forEach((line, row) => {
    for (let col = 0; col < rowLength(row); col++) {
      const index = COLOR_LETTERS.indexOf(line[col] ?? ".");
      grid[row][col] = index >= 0 ? index : null;
    }
  });
  return grid;
}

export function forEachBubble(grid: Grid, fn: (row: number, col: number, color: number) => void) {
  grid.forEach((line, row) =>
    line.forEach((color, col) => {
      if (color !== null) fn(row, col, color);
    }),
  );
}

export function isEmpty(grid: Grid): boolean {
  return grid.every((line) => line.every((color) => color === null));
}

// 盤面に残っている色
export function colorsOnBoard(grid: Grid): number[] {
  const set = new Set<number>();
  forEachBubble(grid, (_row, _col, color) => set.add(color));
  return [...set].sort((a, b) => a - b);
}

// 同じ色でつながっているマス
export function findGroup(grid: Grid, start: Cell): Cell[] {
  const color = grid[start.row][start.col];
  if (color === null) return [];
  const seen = new Set([`${start.row},${start.col}`]);
  const stack = [start];
  const group: Cell[] = [];
  while (stack.length > 0) {
    const cell = stack.pop()!;
    group.push(cell);
    for (const next of neighbors(cell.row, cell.col)) {
      const key = `${next.row},${next.col}`;
      if (seen.has(key) || grid[next.row][next.col] !== color) continue;
      seen.add(key);
      stack.push(next);
    }
  }
  return group;
}

// 天井（いちばん上の段）までつながっていない玉
export function findFloating(grid: Grid): Cell[] {
  const seen = new Set<string>();
  const stack: Cell[] = [];
  grid[0].forEach((color, col) => {
    if (color !== null) {
      seen.add(`0,${col}`);
      stack.push({ row: 0, col });
    }
  });
  while (stack.length > 0) {
    const cell = stack.pop()!;
    for (const next of neighbors(cell.row, cell.col)) {
      const key = `${next.row},${next.col}`;
      if (seen.has(key) || grid[next.row][next.col] === null) continue;
      seen.add(key);
      stack.push(next);
    }
  }
  const floating: Cell[] = [];
  forEachBubble(grid, (row, col) => {
    if (!seen.has(`${row},${col}`)) floating.push({ row, col });
  });
  return floating;
}

// ---- 面の用意 ----

// ランダムな面。上から順に、上の段につながるマスにだけ置く。となりと同じ色を出やすくして、かたまりを作る
export function randomStageGrid(stage: number, random: () => number): Grid {
  const grid = emptyGrid();
  const rows = randomRowsOf(stage);
  const colorCount = COLOR_LETTERS.length;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < rowLength(row); col++) {
      const supported =
        row === 0 || neighbors(row, col).some((cell) => cell.row < row && grid[cell.row][cell.col] !== null);
      // 下の段ほど少しまばらにする
      if (!supported || random() > 1 - row * 0.03) continue;
      const near = neighbors(row, col)
        .map((cell) => grid[cell.row][cell.col])
        .filter((color): color is number => color !== null);
      grid[row][col] =
        near.length > 0 && random() < 0.55
          ? near[Math.floor(random() * near.length)]
          : Math.floor(random() * colorCount);
    }
  }
  return grid;
}

function pickColor(state: BubbleState): number {
  const colors = colorsOnBoard(state.grid);
  if (colors.length === 0) return Math.floor(nextRandom(state) * state.colorCount);
  return colors[Math.floor(nextRandom(state) * colors.length)];
}

function loadStage(state: BubbleState, stage: number) {
  state.stage = stage;
  const definition = STAGES[stage - 1];
  state.grid = definition ? parseRows(definition.rows) : randomStageGrid(stage, () => nextRandom(state));
  state.colorCount = colorCountOf(stage);
  state.ceiling = 0;
  state.misses = 0;
  state.missLimit = missLimitOf(stage);
  state.shots = 0;
  state.shot = null;
  state.phase = "aiming";
  state.stageTime = 0;
  state.clearTime = 0;
  state.current = pickColor(state);
  state.next = pickColor(state);
}

export function createInitialState(seed = Math.floor(Math.random() * 2 ** 31), stage = 1): BubbleState {
  const state: BubbleState = {
    stage,
    grid: emptyGrid(),
    ceiling: 0,
    colorCount: 4,
    current: 0,
    next: 0,
    angle: Math.PI / 2,
    shot: null,
    misses: 0,
    missLimit: 5,
    shots: 0,
    score: 0,
    phase: "aiming",
    stageTime: 0,
    clearTime: 0,
    seed,
  };
  loadStage(state, stage);
  return state;
}

// ---- 操作 ----

export function clampAngle(angle: number): number {
  return Math.min(Math.PI - MIN_ANGLE, Math.max(MIN_ANGLE, angle));
}

// 発射台から (x, y) へ向けたときの向き。発射台より下を指したときは、左右の端の向きにする
export function angleToward(x: number, y: number): number {
  const dx = x - SHOOTER_X;
  const dy = SHOOTER_Y - y;
  if (dy <= 0) return dx < 0 ? Math.PI - MIN_ANGLE : MIN_ANGLE;
  return clampAngle(Math.atan2(dy, dx));
}

export function canShoot(state: BubbleState): boolean {
  return state.phase === "aiming";
}

export function shoot(state: BubbleState): BubbleEvent[] {
  if (!canShoot(state)) return [];
  const angle = clampAngle(state.angle);
  state.shot = {
    x: SHOOTER_X,
    y: SHOOTER_Y,
    vx: Math.cos(angle) * SHOT_SPEED,
    vy: -Math.sin(angle) * SHOT_SPEED,
    color: state.current,
  };
  state.current = state.next;
  state.next = pickColor(state);
  state.shots += 1;
  state.phase = "flying";
  return [{ type: "shoot" }];
}

// 撃つ玉と次の玉を入れ替える
export function swap(state: BubbleState): boolean {
  if (state.phase !== "aiming" && state.phase !== "flying") return false;
  if (state.current === state.next) return false;
  [state.current, state.next] = [state.next, state.current];
  return true;
}

// ---- 玉の動き ----

type Moving = { x: number; y: number; vx: number; vy: number };

// 玉を STEP だけ動かす。壁で跳ね返ったら true
function moveShot(shot: Moving): boolean {
  shot.x += shot.vx * STEP;
  shot.y += shot.vy * STEP;
  if (shot.x < RADIUS) {
    shot.x = RADIUS * 2 - shot.x;
    shot.vx = Math.abs(shot.vx);
    return true;
  }
  if (shot.x > FIELD_WIDTH - RADIUS) {
    shot.x = (FIELD_WIDTH - RADIUS) * 2 - shot.x;
    shot.vx = -Math.abs(shot.vx);
    return true;
  }
  return false;
}

// 天井か、盤面の玉に当たったか
function hits(grid: Grid, ceiling: number, x: number, y: number): boolean {
  if (y - RADIUS <= ceilingY(ceiling)) return true;
  // 近くの段だけ調べる
  const approxRow = Math.round((y - ceilingY(ceiling) - RADIUS) / ROW_HEIGHT);
  for (let row = Math.max(0, approxRow - 1); row <= Math.min(GRID_ROWS - 1, approxRow + 1); row++) {
    for (let col = 0; col < rowLength(row); col++) {
      if (grid[row][col] === null) continue;
      const dx = cellX(row, col) - x;
      const dy = cellY(row, ceiling) - y;
      if (dx * dx + dy * dy < HIT_DISTANCE * HIT_DISTANCE) return true;
    }
  }
  return false;
}

// 当たった位置から、玉を置くマスを決める。空いていて、天井かほかの玉にくっつけられるマスのうち、いちばん近いもの
export function attachCell(grid: Grid, ceiling: number, x: number, y: number): Cell | null {
  let best: Cell | null = null;
  let bestDistance = Infinity;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < rowLength(row); col++) {
      if (grid[row][col] !== null) continue;
      const attachable = row === 0 || neighbors(row, col).some((cell) => grid[cell.row][cell.col] !== null);
      if (!attachable) continue;
      const dx = cellX(row, col) - x;
      const dy = cellY(row, ceiling) - y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { row, col };
      }
    }
  }
  return best;
}

// ガイド線: 撃ったときに通る道の折れ目（発射台・跳ね返った点・当たった点）
export function traceShot(state: BubbleState, angle: number, maxBounces: number): { x: number; y: number }[] {
  const moving: Moving = {
    x: SHOOTER_X,
    y: SHOOTER_Y,
    vx: Math.cos(angle) * SHOT_SPEED,
    vy: -Math.sin(angle) * SHOT_SPEED,
  };
  const points = [{ x: moving.x, y: moving.y }];
  let bounces = 0;
  for (let i = 0; i < 2000; i++) {
    const before = { x: moving.x, y: moving.y };
    if (moveShot(moving)) {
      // 跳ね返った点は壁の位置にそろえる
      const wallX = moving.vx > 0 ? RADIUS : FIELD_WIDTH - RADIUS;
      const time = (wallX - before.x) / -moving.vx;
      points.push({ x: wallX, y: before.y + moving.vy * time });
      bounces += 1;
      if (bounces > maxBounces) return points;
    }
    if (hits(state.grid, state.ceiling, moving.x, moving.y)) {
      points.push({ x: moving.x, y: moving.y });
      return points;
    }
  }
  points.push({ x: moving.x, y: moving.y });
  return points;
}

function bubbleAt(cell: Cell, color: number, ceiling: number): PlacedBubble {
  return { x: cellX(cell.row, cell.col), y: cellY(cell.row, ceiling), color };
}

// 落とした数 n のときの点（n × n × DROP_POINTS）。まとめて落とすほど大きい
export function dropPoints(count: number): number {
  return count * count * DROP_POINTS;
}

export function clearBonus(shots: number): number {
  return Math.max(CLEAR_BONUS_MIN, CLEAR_BONUS_MAX - shots * CLEAR_BONUS_PER_SHOT);
}

// 玉をマスに置いて、消える・落ちる・天井が下がる・クリア・終わりを決める
export function placeBubble(state: BubbleState, cell: Cell, color: number): BubbleEvent[] {
  const events: BubbleEvent[] = [];
  state.grid[cell.row][cell.col] = color;
  events.push({ type: "stick", x: cellX(cell.row, cell.col), y: cellY(cell.row, state.ceiling) });

  const group = findGroup(state.grid, cell);
  if (group.length >= MATCH_COUNT) {
    const popped = group.map((c) => bubbleAt(c, state.grid[c.row][c.col]!, state.ceiling));
    for (const c of group) state.grid[c.row][c.col] = null;
    const popPoints = popped.length * POP_POINTS;
    state.score += popPoints;
    events.push({ type: "pop", bubbles: popped, points: popPoints });

    const floating = findFloating(state.grid);
    if (floating.length > 0) {
      const dropped = floating.map((c) => bubbleAt(c, state.grid[c.row][c.col]!, state.ceiling));
      for (const c of floating) state.grid[c.row][c.col] = null;
      const points = dropPoints(dropped.length);
      state.score += points;
      events.push({ type: "drop", bubbles: dropped, points });
    }
  } else {
    state.misses += 1;
    if (state.misses >= state.missLimit) {
      state.misses = 0;
      state.ceiling += 1;
      events.push({ type: "ceiling" });
    }
  }

  if (isEmpty(state.grid)) {
    const bonus = clearBonus(state.shots);
    state.score += bonus;
    state.phase = "clear";
    state.clearTime = 0;
    events.push({ type: "clear", bonus, x: FIELD_WIDTH / 2, y: DEAD_LINE_Y / 2 });
    return events;
  }

  if (isOver(state)) {
    state.phase = "over";
    events.push({ type: "over" });
    return events;
  }

  // 盤面からなくなった色の玉は、残っている色に取り替える
  const colors = colorsOnBoard(state.grid);
  if (!colors.includes(state.current)) state.current = pickColor(state);
  if (!colors.includes(state.next)) state.next = pickColor(state);
  state.phase = "aiming";
  return events;
}

// 下の線に玉がかかったか
export function isOver(state: BubbleState): boolean {
  let over = false;
  forEachBubble(state.grid, (row) => {
    if (row + state.ceiling >= DEAD_ROW) over = true;
  });
  return over;
}

// 時間を STEP だけ進める
export function step(state: BubbleState): BubbleEvent[] {
  const events: BubbleEvent[] = [];
  if (state.phase === "over") return events;
  state.stageTime += STEP;

  if (state.phase === "clear") {
    state.clearTime += STEP;
    if (state.clearTime >= CLEAR_WAIT) {
      loadStage(state, state.stage + 1);
      events.push({ type: "stage", stage: state.stage });
    }
    return events;
  }

  const shot = state.shot;
  if (state.phase !== "flying" || !shot) return events;
  if (moveShot(shot)) events.push({ type: "bounce" });
  if (hits(state.grid, state.ceiling, shot.x, shot.y)) {
    const cell = attachCell(state.grid, state.ceiling, shot.x, shot.y);
    state.shot = null;
    if (!cell) {
      // 置ける場所がない（ふつうは起きない）。盤面があふれたとして終わる
      state.phase = "over";
      events.push({ type: "over" });
      return events;
    }
    events.push(...placeBubble(state, cell, shot.color));
  }
  return events;
}
