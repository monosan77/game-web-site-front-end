// スネークのゲームロジック（React 非依存の純粋関数。乱数は引数で差し替えられる）
import type { Direction } from "@/app/play/[slug]/_games/types";
import { STAGES, type StageDefinition } from "@/app/play/[slug]/_games/snake/stages";

export const GRID_SIZE = 22;
const INITIAL_LENGTH = 3;

// エサをこの数だけ食べるごとに次のステージへ進む（値は調整中）
export const FOODS_PER_STAGE = 10;

// 次のステージの障害物を予告（点滅）する時間（ms）。進むマス数に換算して数える
const OBSTACLE_WARNING_MS = 2000;
// 障害物を実体化しない頭の前方のマス数（出現した障害物に避けようなくぶつからないようにする）
const OBSTACLE_SAFE_AHEAD = 3;

export type Difficulty = "easy" | "normal" | "hard";

// 1マス進む間隔（ms）。難易度で最初の速さが変わり、エサを食べるたびに短くなる（速くなる）
const START_INTERVALS: Record<Difficulty, number> = {
  easy: 170,
  normal: 140,
  hard: 110,
};
const MIN_INTERVAL = 60;
const INTERVAL_STEP = 3;

export function stepInterval(difficulty: Difficulty, eaten: number): number {
  return Math.max(MIN_INTERVAL, START_INTERVALS[difficulty] - eaten * INTERVAL_STEP);
}

// エサ1個の点数は、食べた時点の速さで決める（速いほど高い）。難易度に関係なく同じ速さなら同じ点数になり、
// 1つのランキングで比べられる
export function foodScore(interval: number): number {
  return Math.round(1500 / interval);
}

export type Point = { x: number; y: number };

export type SnakeState = {
  difficulty: Difficulty;
  // 1始まりのステージ番号
  stage: number;
  // ぶつかるとゲームオーバーになる障害物
  obstacles: Point[];
  // これから出現する障害物（まだぶつからない）
  pendingObstacles: Point[];
  // 予告が終わるまでの残りマス数。0 になると、空いているマスから順に障害物が実体化する
  warningSteps: number;
  // 先頭が頭
  snake: Point[];
  direction: Direction;
  // 盤面が埋まったら null
  food: Point | null;
  score: number;
  eaten: number;
  over: boolean;
};

export type StepResult = {
  state: SnakeState;
  // このマスで食べたエサの点数（食べていなければ 0）
  gained: number;
  // 次のステージに進んだか
  stageAdvanced: boolean;
};

type Random = () => number;

const VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export function isOpposite(a: Direction, b: Direction): boolean {
  return OPPOSITES[a] === b;
}

function key(p: Point): string {
  return `${p.x}:${p.y}`;
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

// 2周目以降は1ステージ目（障害物なし）を飛ばして繰り返す
export function stageDefinition(stage: number): StageDefinition {
  const index = stage <= STAGES.length ? stage - 1 : 1 + ((stage - 2) % (STAGES.length - 1));
  return STAGES[index];
}

// 次のステージまでに食べるエサの残り数
export function foodsToNextStage(eaten: number): number {
  return FOODS_PER_STAGE - (eaten % FOODS_PER_STAGE);
}

function placeFood(occupied: Point[], random: Random): Point | null {
  const blocked = new Set(occupied.map(key));
  const cells: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!blocked.has(`${x}:${y}`)) {
        cells.push({ x, y });
      }
    }
  }
  return cells.length > 0 ? cells[Math.floor(random() * cells.length)] : null;
}

// 予告が終わった障害物のうち、体と頭の前方にかからないものを実体化する。かかるものは空くまで待つ
function settleObstacles(state: SnakeState): SnakeState {
  if (state.warningSteps > 0 || state.pendingObstacles.length === 0) {
    return state;
  }
  const head = state.snake[0];
  const vector = VECTORS[state.direction];
  const unsafe = new Set([
    ...state.snake.map(key),
    ...Array.from({ length: OBSTACLE_SAFE_AHEAD }, (_, i) =>
      key({ x: head.x + vector.x * (i + 1), y: head.y + vector.y * (i + 1) }),
    ),
  ]);
  const settled = state.pendingObstacles.filter((p) => !unsafe.has(key(p)));
  if (settled.length === 0) {
    return state;
  }
  return {
    ...state,
    obstacles: [...state.obstacles, ...settled],
    pendingObstacles: state.pendingObstacles.filter((p) => unsafe.has(key(p))),
  };
}

// 盤面の中央から右向きで始める（1ステージ目は障害物がない）
export function createInitialState(difficulty: Difficulty, random: Random = Math.random): SnakeState {
  const y = Math.floor(GRID_SIZE / 2);
  const headX = Math.floor(GRID_SIZE / 2) - 2;
  const snake = Array.from({ length: INITIAL_LENGTH }, (_, i) => ({ x: headX - i, y }));
  const obstacles = stageDefinition(1).obstacles(GRID_SIZE);
  return {
    difficulty,
    stage: 1,
    obstacles,
    pendingObstacles: [],
    warningSteps: 0,
    snake,
    direction: "right",
    food: placeFood([...snake, ...obstacles], random),
    score: 0,
    eaten: 0,
    over: false,
  };
}

// 次のステージへ。ヘビはそのまま進み続け、前のステージの障害物は消え、新しい障害物は予告のあと出現する
function advanceStage(state: SnakeState, random: Random): SnakeState {
  const stage = state.stage + 1;
  const pendingObstacles = stageDefinition(stage).obstacles(GRID_SIZE);
  const interval = stepInterval(state.difficulty, state.eaten);
  const blockedForFood = [...state.snake, ...pendingObstacles];
  const foodBlocked = state.food === null || pendingObstacles.some((p) => samePoint(p, state.food!));
  return {
    ...state,
    stage,
    obstacles: [],
    pendingObstacles,
    warningSteps: Math.ceil(OBSTACLE_WARNING_MS / interval),
    // エサが障害物の予定地にあれば置き直す
    food: foodBlocked ? placeFood(blockedForFood, random) : state.food,
  };
}

// 1マス進める。反対方向（自分の体の方向）への転換は無視して直進する
export function step(state: SnakeState, requested: Direction, random: Random = Math.random): StepResult {
  const direction = isOpposite(state.direction, requested) ? state.direction : requested;
  const vector = VECTORS[direction];
  const head = { x: state.snake[0].x + vector.x, y: state.snake[0].y + vector.y };

  const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID_SIZE || head.y >= GRID_SIZE;
  const hitObstacle = state.obstacles.some((p) => samePoint(p, head));
  const ate = state.food !== null && samePoint(head, state.food);
  // 伸びないときは尻尾が同時に動くので、今の尻尾のマスへは進める
  const body = ate ? state.snake : state.snake.slice(0, -1);
  const hitSelf = body.some((p) => samePoint(p, head));

  if (hitWall || hitObstacle || hitSelf) {
    return { state: { ...state, direction, over: true }, gained: 0, stageAdvanced: false };
  }

  const snake = [head, ...body];
  const moved: SnakeState = { ...state, snake, direction, warningSteps: Math.max(0, state.warningSteps - 1) };

  if (!ate) {
    return { state: settleObstacles(moved), gained: 0, stageAdvanced: false };
  }

  const gained = foodScore(stepInterval(state.difficulty, state.eaten));
  const eaten = state.eaten + 1;
  const fed: SnakeState = {
    ...moved,
    score: state.score + gained,
    eaten,
    food: placeFood([...snake, ...state.obstacles, ...state.pendingObstacles], random),
  };

  if (eaten % FOODS_PER_STAGE === 0) {
    return { state: advanceStage(fed, random), gained, stageAdvanced: true };
  }
  // 盤面を埋め尽くしたら完走として終了する
  return { state: { ...settleObstacles(fed), over: fed.food === null }, gained, stageAdvanced: false };
}
