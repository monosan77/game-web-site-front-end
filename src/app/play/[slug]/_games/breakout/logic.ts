// ブロック崩しのゲームロジック（React 非依存。乱数は引数で差し替えられる）
// 座標は盤面の論理サイズ（FIELD_WIDTH × FIELD_HEIGHT）で扱い、描画時に画面の大きさへ拡大縮小する
import {
  RANDOM_STAGE_NAME,
  STAGES,
  generateRandomRows,
} from "@/app/play/[slug]/_games/breakout/stages";

export const FIELD_WIDTH = 480;
export const FIELD_HEIGHT = 600;

export const PADDLE_WIDTH = 84;
export const PADDLE_HEIGHT = 12;
// パドルの上端の y 座標
export const PADDLE_Y = FIELD_HEIGHT - 44;
export const BALL_RADIUS = 7;

const INITIAL_LIVES = 3;

const BLOCK_COLUMNS = 10;
const BLOCK_TOP = 64;
const BLOCK_HEIGHT = 20;
const BLOCK_GAP = 4;
const BLOCK_SIDE_MARGIN = 16;
const BLOCK_WIDTH =
  (FIELD_WIDTH - BLOCK_SIDE_MARGIN * 2 - BLOCK_GAP * (BLOCK_COLUMNS - 1)) /
  BLOCK_COLUMNS;

// ボールの速さ（論理 px / 秒）。ステージが進むごとに速くなる
const BASE_BALL_SPEED = 360;
const MAX_BALL_SPEED = 960;
// この面でちょうど最高速度になるよう、1面ごとに同じ量ずつ速くする（1面ごとの増え方は約5.7%）
const MAX_SPEED_STAGE = 30;
const STAGE_SPEED_UP = (MAX_BALL_SPEED / BASE_BALL_SPEED - 1) / (MAX_SPEED_STAGE - 1);
// パドルの端で打ち返したときの最大の角度（真上からの傾き）
const MAX_BOUNCE_ANGLE = Math.PI / 3;
// 真ん中で打ち返しても最低限この角度は傾ける（真上と真下を往復し続けるのを防ぐ）
const MIN_BOUNCE_ANGLE = 0.15;
// 発射するときの角度のばらつき（真上からの傾き）
const LAUNCH_ANGLE_SPREAD = 0.35;
// 速いボールがブロックをすり抜けないよう、1フレームをこの時間ごとに分けて動かす（秒）
const SUBSTEP = 1 / 240;

// アイテム
export const ITEM_WIDTH = 30;
export const ITEM_HEIGHT = 14;
const ITEM_FALL_SPEED = 150;
// ワイド: パドルの幅の倍率と効果時間（秒）
const WIDE_PADDLE_SCALE = 1.5;
export const WIDE_DURATION = 12;
// 貫通: 効果時間（秒）
export const PIERCE_DURATION = 8;
// マルチボール: 1つのボールから左右に分かれる角度と、ボールの最大数
const MULTI_SPLIT_ANGLE = 0.45;
const MAX_BALLS = 6;

export const BLOCK_POINTS = { normal: 10, hard: 30, bomb: 10 } as const;
// パドルに戻るまでに続けて壊した数を倍率にする（上限あり）
export const MAX_COMBO_MULTIPLIER = 5;
export const STAGE_CLEAR_BONUS = 300;
// 速くクリアするほど入るタイムボーナス。発射してからの時間（秒）に応じて減っていく。
// ブロックが多い面ほどクリアに時間がかかるので、減り方をブロック数に合わせて緩やかにする
// （BASE_STAGE_BLOCKS 個の面で TIME_BONUS_PER_SECOND 点/秒。40個の面ならその半分）
const TIME_BONUS_MAX = 1000;
const TIME_BONUS_PER_SECOND = 10;
const BASE_STAGE_BLOCKS = 20;

export function timeBonus(stageTime: number, stageBlocks: number): number {
  const perSecond =
    (TIME_BONUS_PER_SECOND * BASE_STAGE_BLOCKS) /
    Math.max(stageBlocks, BASE_STAGE_BLOCKS);
  return Math.max(0, Math.round(TIME_BONUS_MAX - stageTime * perSecond));
}

export type ItemKind = "multi" | "wide" | "pierce";
// wall は壊せない（ステージクリアの条件に含めない）
export type BlockKind = "normal" | "hard" | "bomb" | "wall";

export type Block = {
  id: string;
  row: number;
  col: number;
  kind: BlockKind;
  hp: number;
  // 壊すと落ちてくるアイテム
  item?: ItemKind;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Ball = { x: number; y: number; vx: number; vy: number };

// 落ちてくるアイテム（x, y は中心）
export type FallingItem = { id: string; kind: ItemKind; x: number; y: number };

export type BreakoutState = {
  stage: number;
  lives: number;
  score: number;
  // パドルに戻るまでに続けて壊した数
  combo: number;
  blocks: Block[];
  // パドルの中心の x 座標
  paddleX: number;
  balls: Ball[];
  items: FallingItem[];
  // アイテムの効果の残り時間（秒）
  wideTime: number;
  pierceTime: number;
  // このステージで発射してからの時間（秒）。発射待ちの間は進まない
  stageTime: number;
  // このステージの開始時の、壊せるブロックの数（タイムボーナスの減り方に使う）
  stageBlocks: number;
  // ボールがパドルに乗って発射を待っているか
  serving: boolean;
  over: boolean;
};

export type BreakoutEvent =
  | {
      type: "blockHit";
      block: Block;
      destroyed: boolean;
      points: number;
      combo: number;
    }
  | { type: "explosion"; x: number; y: number }
  | { type: "itemCaught"; kind: ItemKind }
  | { type: "paddleHit" }
  | { type: "lifeLost" }
  | { type: "stageClear"; bonus: number; timeBonus: number }
  | { type: "gameOver" };

type Random = () => number;

// ステージの並びの文字 → ブロックの種類とアイテム
const CELLS: Record<string, { kind: BlockKind; item?: ItemKind }> = {
  "1": { kind: "normal" },
  "2": { kind: "hard" },
  B: { kind: "bomb" },
  "#": { kind: "wall" },
  M: { kind: "normal", item: "multi" },
  W: { kind: "normal", item: "wide" },
  P: { kind: "normal", item: "pierce" },
};

export const STAGE_CELL_CHARS = [".", ...Object.keys(CELLS)];

// 用意した面か。これより先はランダムな並びになる
export function isRandomStage(stage: number): boolean {
  return stage > STAGES.length;
}

export function stageName(stage: number): string {
  return isRandomStage(stage) ? RANDOM_STAGE_NAME : STAGES[stage - 1].name;
}

// ステージの並び。13面目以降は毎回ランダムに作る（繰り返し遊ぶ前提なので、運の要素も楽しみの一つとする）
export function stageRows(
  stage: number,
  random: Random = Math.random,
): string[] {
  return isRandomStage(stage)
    ? generateRandomRows(random)
    : STAGES[stage - 1].rows;
}

export function ballSpeed(stage: number): number {
  return Math.min(
    MAX_BALL_SPEED,
    BASE_BALL_SPEED * (1 + STAGE_SPEED_UP * (stage - 1)),
  );
}

export function comboMultiplier(combo: number): number {
  return Math.min(Math.max(combo, 1), MAX_COMBO_MULTIPLIER);
}

export function paddleWidth(state: Pick<BreakoutState, "wideTime">): number {
  return state.wideTime > 0 ? PADDLE_WIDTH * WIDE_PADDLE_SCALE : PADDLE_WIDTH;
}

function isBreakable(block: Block): boolean {
  return block.kind !== "wall";
}

export function buildBlocks(
  stage: number,
  random: Random = Math.random,
): Block[] {
  return stageRows(stage, random).flatMap((line, row) =>
    [...line].flatMap((cell, col): Block[] => {
      const def = CELLS[cell];
      if (!def) {
        return [];
      }
      return [
        {
          id: `${stage}-${row}-${col}`,
          row,
          col,
          kind: def.kind,
          hp: def.kind === "hard" ? 2 : 1,
          item: def.item,
          x: BLOCK_SIDE_MARGIN + col * (BLOCK_WIDTH + BLOCK_GAP),
          y: BLOCK_TOP + row * (BLOCK_HEIGHT + BLOCK_GAP),
          width: BLOCK_WIDTH,
          height: BLOCK_HEIGHT,
        },
      ];
    }),
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ballOnPaddle(paddleX: number): Ball {
  return { x: paddleX, y: PADDLE_Y - BALL_RADIUS - 1, vx: 0, vy: 0 };
}

// ミス・ステージクリアのあと: ボール1つをパドルに乗せて発射待ちにする。
// ワイド・貫通の効果は、ミスしたときだけ切る（ステージが短いので、クリアのたびに切れるともったいないため）
function resetToServe(
  state: BreakoutState,
  { keepEffects }: { keepEffects: boolean },
): BreakoutState {
  return {
    ...state,
    combo: 0,
    items: [],
    wideTime: keepEffects ? state.wideTime : 0,
    pierceTime: keepEffects ? state.pierceTime : 0,
    serving: true,
    balls: [ballOnPaddle(state.paddleX)],
  };
}

// ステージの開始時の状態（ブロック・経過時間）
function stageStart(
  stage: number,
  random: Random = Math.random,
): Pick<BreakoutState, "stage" | "blocks" | "stageTime" | "stageBlocks"> {
  const blocks = buildBlocks(stage, random);
  return {
    stage,
    blocks,
    stageTime: 0,
    stageBlocks: blocks.filter(isBreakable).length,
  };
}

export function createInitialState(): BreakoutState {
  return resetToServe(
    {
      ...stageStart(1),
      lives: INITIAL_LIVES,
      score: 0,
      combo: 0,
      paddleX: FIELD_WIDTH / 2,
      balls: [],
      items: [],
      wideTime: 0,
      pierceTime: 0,
      serving: true,
      over: false,
    },
    { keepEffects: false },
  );
}

// パドルを x の位置へ動かす（盤面からはみ出さないようにする）。発射前はボールもパドルと一緒に動く
export function movePaddle(state: BreakoutState, x: number): BreakoutState {
  if (state.over) {
    return state;
  }
  const half = paddleWidth(state) / 2;
  const paddleX = clamp(x, half, FIELD_WIDTH - half);
  return {
    ...state,
    paddleX,
    balls: state.serving ? [ballOnPaddle(paddleX)] : state.balls,
  };
}

export function launch(
  state: BreakoutState,
  random: Random = Math.random,
): BreakoutState {
  if (!state.serving || state.over) {
    return state;
  }
  const angle = (random() * 2 - 1) * LAUNCH_ANGLE_SPREAD;
  const speed = ballSpeed(state.stage);
  const ball = {
    ...state.balls[0],
    vx: speed * Math.sin(angle),
    vy: -speed * Math.cos(angle),
  };
  return { ...state, serving: false, balls: [ball] };
}

// ボールが当たったブロック（1回の移動で1つだけ）
function hitBlock(ball: Ball, blocks: Block[]): Block | undefined {
  return blocks.find((block) => {
    const nearestX = clamp(ball.x, block.x, block.x + block.width);
    const nearestY = clamp(ball.y, block.y, block.y + block.height);
    return (
      (ball.x - nearestX) ** 2 + (ball.y - nearestY) ** 2 <= BALL_RADIUS ** 2
    );
  });
}

// ブロックの面に応じて跳ね返す。当たった面の外向きに速度を向け、同じブロックで二重に反転しないようにする
function bounceOffBlock(ball: Ball, block: Block) {
  const centerX = block.x + block.width / 2;
  const centerY = block.y + block.height / 2;
  const withinX = ball.x >= block.x && ball.x <= block.x + block.width;
  const withinY = ball.y >= block.y && ball.y <= block.y + block.height;
  // 角に当たったときは、ブロックの縦横比をならしたうえで、中心からのずれが大きい方向に跳ね返す
  const horizontal =
    withinY ||
    (!withinX &&
      Math.abs(ball.x - centerX) / block.width >
        Math.abs(ball.y - centerY) / block.height);
  if (horizontal) {
    ball.vx = ball.x < centerX ? -Math.abs(ball.vx) : Math.abs(ball.vx);
  } else {
    ball.vy = ball.y < centerY ? -Math.abs(ball.vy) : Math.abs(ball.vy);
  }
}

function rotate(ball: Ball, angle: number): Ball {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    ...ball,
    vx: ball.vx * cos - ball.vy * sin,
    vy: ball.vx * sin + ball.vy * cos,
  };
}

// ブロックを壊す。爆弾は周り8マスの（壁以外の）ブロックも壊し、隣の爆弾にも連鎖する。
// 壊した数だけコンボが伸び、アイテム入りのブロックからはアイテムが落ちてくる
function destroyBlocks(
  next: BreakoutState,
  first: Block,
  events: BreakoutEvent[],
) {
  const queue = [first];
  while (queue.length > 0) {
    const block = queue.shift()!;
    if (!next.blocks.some((b) => b.id === block.id)) {
      continue;
    }
    next.blocks = next.blocks.filter((b) => b.id !== block.id);
    next.combo += 1;
    const points =
      BLOCK_POINTS[block.kind as keyof typeof BLOCK_POINTS] *
      comboMultiplier(next.combo);
    next.score += points;
    events.push({
      type: "blockHit",
      block,
      destroyed: true,
      points,
      combo: next.combo,
    });

    const centerX = block.x + block.width / 2;
    const centerY = block.y + block.height / 2;
    if (block.item) {
      next.items = [
        ...next.items,
        { id: block.id, kind: block.item, x: centerX, y: centerY },
      ];
    }
    if (block.kind === "bomb") {
      events.push({ type: "explosion", x: centerX, y: centerY });
      queue.push(
        ...next.blocks.filter(
          (b) =>
            isBreakable(b) &&
            Math.abs(b.row - block.row) <= 1 &&
            Math.abs(b.col - block.col) <= 1,
        ),
      );
    }
  }
}

function applyItem(next: BreakoutState, kind: ItemKind) {
  if (kind === "wide") {
    next.wideTime = WIDE_DURATION;
  } else if (kind === "pierce") {
    next.pierceTime = PIERCE_DURATION;
  } else {
    const split = next.balls.flatMap((ball) => [
      ball,
      rotate(ball, MULTI_SPLIT_ANGLE),
      rotate(ball, -MULTI_SPLIT_ANGLE),
    ]);
    next.balls = split.slice(0, MAX_BALLS);
  }
}

// 1つのボールを h 秒動かす。下に落ちたら false を返す
function moveBall(
  next: BreakoutState,
  ball: Ball,
  h: number,
  events: BreakoutEvent[],
): boolean {
  ball.x += ball.vx * h;
  ball.y += ball.vy * h;

  // 左右と上の壁
  if (ball.x - BALL_RADIUS < 0) {
    ball.x = BALL_RADIUS;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + BALL_RADIUS > FIELD_WIDTH) {
    ball.x = FIELD_WIDTH - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx);
  }
  if (ball.y - BALL_RADIUS < 0) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
  }

  // パドル。当たった位置が端に近いほど斜めに打ち返す
  const half = paddleWidth(next) / 2;
  const onPaddle =
    ball.vy > 0 &&
    ball.y + BALL_RADIUS >= PADDLE_Y &&
    ball.y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT &&
    Math.abs(ball.x - next.paddleX) <= half + BALL_RADIUS;
  if (onPaddle) {
    const offset = clamp((ball.x - next.paddleX) / half, -1, 1);
    // ちょうど真ん中のときは、来た向きに合わせて傾ける
    const side = offset !== 0 ? Math.sign(offset) : ball.vx < 0 ? -1 : 1;
    const angle =
      side * Math.max(Math.abs(offset) * MAX_BOUNCE_ANGLE, MIN_BOUNCE_ANGLE);
    const speed = ballSpeed(next.stage);
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
    ball.y = PADDLE_Y - BALL_RADIUS;
    next.combo = 0;
    events.push({ type: "paddleHit" });
  }

  // ブロック。貫通中は壊せるブロックを跳ね返らずに壊す
  const block = hitBlock(ball, next.blocks);
  if (block) {
    if (!isBreakable(block)) {
      bounceOffBlock(ball, block);
    } else if (next.pierceTime > 0) {
      destroyBlocks(next, block, events);
    } else {
      bounceOffBlock(ball, block);
      if (block.hp > 1) {
        next.blocks = next.blocks.map((b) =>
          b.id === block.id ? { ...b, hp: b.hp - 1 } : b,
        );
        events.push({
          type: "blockHit",
          block,
          destroyed: false,
          points: 0,
          combo: next.combo,
        });
      } else {
        destroyBlocks(next, block, events);
      }
    }
  }

  return ball.y - BALL_RADIUS <= FIELD_HEIGHT;
}

// 落ちてくるアイテムを h 秒動かし、パドルで取ったものの効果を出す
function moveItems(next: BreakoutState, h: number, events: BreakoutEvent[]) {
  const half = paddleWidth(next) / 2;
  const remaining: FallingItem[] = [];
  for (const item of next.items) {
    const y = item.y + ITEM_FALL_SPEED * h;
    const caught =
      y + ITEM_HEIGHT / 2 >= PADDLE_Y &&
      y - ITEM_HEIGHT / 2 <= PADDLE_Y + PADDLE_HEIGHT &&
      Math.abs(item.x - next.paddleX) <= half + ITEM_WIDTH / 2;
    if (caught) {
      applyItem(next, item.kind);
      events.push({ type: "itemCaught", kind: item.kind });
    } else if (y - ITEM_HEIGHT / 2 <= FIELD_HEIGHT) {
      remaining.push({ ...item, y });
    }
  }
  next.items = remaining;
}

// 経過時間 dt（秒）だけ進める。起きたこと（ブロックを壊した、ミスした、など）を events で返す
export function update(
  state: BreakoutState,
  dt: number,
  random: Random = Math.random,
): { state: BreakoutState; events: BreakoutEvent[] } {
  if (state.serving || state.over || dt <= 0) {
    return { state, events: [] };
  }

  const events: BreakoutEvent[] = [];
  const next: BreakoutState = {
    ...state,
    balls: state.balls.map((ball) => ({ ...ball })),
    wideTime: Math.max(0, state.wideTime - dt),
    pierceTime: Math.max(0, state.pierceTime - dt),
    stageTime: state.stageTime + dt,
  };
  const steps = Math.ceil(dt / SUBSTEP);
  const h = dt / steps;

  for (let i = 0; i < steps; i++) {
    moveItems(next, h, events);
    next.balls = next.balls.filter((ball) => moveBall(next, ball, h, events));

    if (!next.blocks.some(isBreakable)) {
      const bonus = timeBonus(next.stageTime, next.stageBlocks);
      next.score += STAGE_CLEAR_BONUS + bonus;
      events.push({
        type: "stageClear",
        bonus: STAGE_CLEAR_BONUS,
        timeBonus: bonus,
      });
      return {
        state: resetToServe(
          { ...next, ...stageStart(next.stage + 1, random) },
          { keepEffects: true },
        ),
        events,
      };
    }

    // ボールを全部落とした
    if (next.balls.length === 0) {
      const lives = next.lives - 1;
      events.push({ type: "lifeLost" });
      if (lives <= 0) {
        events.push({ type: "gameOver" });
        return {
          state: { ...next, lives: 0, combo: 0, items: [], over: true },
          events,
        };
      }
      return {
        state: resetToServe({ ...next, lives }, { keepEffects: false }),
        events,
      };
    }
  }

  return { state: next, events };
}
