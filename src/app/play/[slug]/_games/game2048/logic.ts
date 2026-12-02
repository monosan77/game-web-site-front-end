// 2048 のゲームロジック（React 非依存の純粋関数。乱数は引数で差し替えられる）
import type { Direction } from "@/app/play/[slug]/_games/types";

export const BOARD_SIZE = 4;
export const WINNING_VALUE = 2048;

// 新しく出るタイルが 4 になる確率（それ以外は 2）
const FOUR_PROBABILITY = 0.1;

export type Tile = {
  id: number;
  value: number;
  row: number;
  col: number;
  // 合体して生まれたタイル。描画時は合体元の2枚を移動先まで動かしてから、このタイルを表示する
  mergedFrom?: [Tile, Tile];
  // このターンに出現したタイル
  isNew?: boolean;
};

export type GameState = {
  tiles: Tile[];
  score: number;
  // 次に払い出すタイルID（描画時の key に使うため、同じ値を使い回さない）
  nextId: number;
  // 2048 に到達したか（到達後もそのまま続けられる）
  won: boolean;
  over: boolean;
};

export type MoveResult = {
  state: GameState;
  moved: boolean;
  // このターンの合体で増えた点数
  gained: number;
};

type Random = () => number;

function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

function emptyCells(tiles: Tile[]): { row: number; col: number }[] {
  const occupied = new Set(tiles.map((tile) => cellKey(tile.row, tile.col)));
  const cells: { row: number; col: number }[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!occupied.has(cellKey(row, col))) {
        cells.push({ row, col });
      }
    }
  }
  return cells;
}

// 空いているマスにランダムでタイルを1枚置く（空きがなければそのまま返す）
function spawnTile(tiles: Tile[], nextId: number, random: Random): { tiles: Tile[]; nextId: number } {
  const cells = emptyCells(tiles);
  if (cells.length === 0) {
    return { tiles, nextId };
  }
  const cell = cells[Math.floor(random() * cells.length)];
  const value = random() < FOUR_PROBABILITY ? 4 : 2;
  return {
    tiles: [...tiles, { id: nextId, value, row: cell.row, col: cell.col, isNew: true }],
    nextId: nextId + 1,
  };
}

function canMove(tiles: Tile[]): boolean {
  if (tiles.length < BOARD_SIZE * BOARD_SIZE) {
    return true;
  }
  const values = new Map(tiles.map((tile) => [cellKey(tile.row, tile.col), tile.value]));
  return tiles.some(
    (tile) =>
      values.get(cellKey(tile.row, tile.col + 1)) === tile.value ||
      values.get(cellKey(tile.row + 1, tile.col)) === tile.value,
  );
}

export function createInitialState(random: Random = Math.random): GameState {
  const first = spawnTile([], 1, random);
  const second = spawnTile(first.tiles, first.nextId, random);
  return { tiles: second.tiles, score: 0, nextId: second.nextId, won: false, over: false };
}

// 列（line）の i 番目（移動方向の先頭から数える）のマス
function cellOf(direction: Direction, line: number, index: number): { row: number; col: number } {
  switch (direction) {
    case "left":
      return { row: line, col: index };
    case "right":
      return { row: line, col: BOARD_SIZE - 1 - index };
    case "up":
      return { row: index, col: line };
    case "down":
      return { row: BOARD_SIZE - 1 - index, col: line };
  }
}

export function move(state: GameState, direction: Direction, random: Random = Math.random): MoveResult {
  // 前のターンの合体元・出現フラグは描画用なので持ち越さない
  const grid = new Map(
    state.tiles.map((tile) => [
      cellKey(tile.row, tile.col),
      { id: tile.id, value: tile.value, row: tile.row, col: tile.col },
    ]),
  );

  let nextId = state.nextId;
  let gained = 0;
  let moved = false;
  const tiles: Tile[] = [];

  for (let line = 0; line < BOARD_SIZE; line++) {
    // 移動方向の先頭から順に詰めていき、直前に置いたタイルと同じ値なら合体する（1回の移動で合体は1回まで）
    const placed: Tile[] = [];
    for (let index = 0; index < BOARD_SIZE; index++) {
      const { row, col } = cellOf(direction, line, index);
      const tile = grid.get(cellKey(row, col));
      if (!tile) {
        continue;
      }

      const last = placed.at(-1);
      if (last && !last.mergedFrom && last.value === tile.value) {
        const value = tile.value * 2;
        const target = { row: last.row, col: last.col };
        placed[placed.length - 1] = {
          id: nextId++,
          value,
          ...target,
          mergedFrom: [last, { ...tile, ...target }],
        };
        gained += value;
        moved = true;
        continue;
      }

      const target = cellOf(direction, line, placed.length);
      if (target.row !== tile.row || target.col !== tile.col) {
        moved = true;
      }
      placed.push({ ...tile, ...target });
    }
    tiles.push(...placed);
  }

  if (!moved) {
    return { state, moved: false, gained: 0 };
  }

  const spawned = spawnTile(tiles, nextId, random);
  return {
    state: {
      tiles: spawned.tiles,
      score: state.score + gained,
      nextId: spawned.nextId,
      won: state.won || spawned.tiles.some((tile) => tile.value >= WINNING_VALUE),
      over: !canMove(spawned.tiles),
    },
    moved: true,
    gained,
  };
}
