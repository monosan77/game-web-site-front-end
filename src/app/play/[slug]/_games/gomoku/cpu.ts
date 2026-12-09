// 五目並べの CPU（React 非依存）。盤の上の「5マスの窓」（縦・横・斜めに5つ続くマス）ごとに、
// 片方の色だけが入っている窓を、入っている数に応じて評価する。弱い相手は1手の評価だけ、強い相手は先を読む
import { SIZE, WIN_LENGTH } from "@/app/play/[slug]/_games/gomoku/constants";
import { DIRECTIONS, inside, opponentOf, toIndex, type Board, type Color } from "@/app/play/[slug]/_games/gomoku/logic";
import type { Opponent } from "@/app/play/[slug]/_games/gomoku/opponents";

// 窓の中の自分の石の数ごとの値（相手の石が1つでも入った窓は 0）
const WINDOW_VALUES = [0, 2, 24, 260, 3200, 1_000_000];
// 勝ちの評価（先を読んで勝てると分かった手）
const WIN_SCORE = 100_000_000;

// すべての窓（マスの番号5つ）と、マスごとに、そのマスを含む窓の番号
const WINDOWS: number[][] = [];
const CELL_WINDOWS: number[][] = Array.from({ length: SIZE * SIZE }, () => []);
for (let row = 0; row < SIZE; row++) {
  for (let col = 0; col < SIZE; col++) {
    for (const [dr, dc] of DIRECTIONS) {
      const endRow = row + dr * (WIN_LENGTH - 1);
      const endCol = col + dc * (WIN_LENGTH - 1);
      if (!inside(endRow, endCol)) continue;
      const cells = Array.from({ length: WIN_LENGTH }, (_, i) => toIndex(row + dr * i, col + dc * i));
      const id = WINDOWS.length;
      WINDOWS.push(cells);
      for (const cell of cells) CELL_WINDOWS[cell].push(id);
    }
  }
}

function countIn(board: Board, window: number[], color: Color): { mine: number; theirs: number } {
  let mine = 0;
  let theirs = 0;
  for (const cell of window) {
    if (board[cell] === color) mine++;
    else if (board[cell] !== 0) theirs++;
  }
  return { mine, theirs };
}

// 石の近く（2マス以内）の空きマス。盤が空なら真ん中
export function candidates(board: Board): number[] {
  const result: number[] = [];
  let any = false;
  for (let index = 0; index < board.length; index++) {
    if (board[index] !== 0) {
      any = true;
      continue;
    }
    const row = Math.floor(index / SIZE);
    const col = index % SIZE;
    let near = false;
    for (let dr = -2; dr <= 2 && !near; dr++) {
      for (let dc = -2; dc <= 2 && !near; dc++) {
        if ((dr !== 0 || dc !== 0) && inside(row + dr, col + dc) && board[toIndex(row + dr, col + dc)] !== 0) {
          near = true;
        }
      }
    }
    if (near) result.push(index);
  }
  if (!any) return [toIndex(Math.floor(SIZE / 2), Math.floor(SIZE / 2))];
  return result;
}

// 1手の評価: そこに置くと自分の窓がどれだけ育つか（攻め）と、相手の窓をどれだけつぶせるか（守り）
export function moveValue(board: Board, index: number, color: Color, attack = 1, defense = 1): number {
  let attackValue = 0;
  let defenseValue = 0;
  for (const id of CELL_WINDOWS[index]) {
    const { mine, theirs } = countIn(board, WINDOWS[id], color);
    // 自分の石が4つ入った窓を埋めると5つ並ぶ（勝ち）。ほかの手よりいつも先に選ぶ
    if (theirs === 0 && mine === WIN_LENGTH - 1) return WIN_SCORE;
    if (theirs === 0) attackValue += WINDOW_VALUES[mine + 1] - WINDOW_VALUES[mine];
    if (mine === 0) defenseValue += WINDOW_VALUES[theirs + 1] - WINDOW_VALUES[theirs];
  }
  return attackValue * attack + defenseValue * defense;
}

// color があと1手で5つ並べられる空きマス（自分の石が4つ・相手の石が0の窓の、残りの1マス）
export function winningCells(board: Board, color: Color): Set<number> {
  const cells = new Set<number>();
  for (const window of WINDOWS) {
    const { mine, theirs } = countIn(board, window, color);
    if (mine === WIN_LENGTH - 1 && theirs === 0) {
      for (const cell of window) if (board[cell] === 0) cells.add(cell);
    }
  }
  return cells;
}

// 盤全体の評価（color から見て）。次に打つ側（color）の並びは、1手早く伸ばせるので少し重く見る
const TEMPO = 1.25;
export function evaluate(board: Board, color: Color): number {
  let score = 0;
  for (const window of WINDOWS) {
    const { mine, theirs } = countIn(board, window, color);
    if (theirs === 0) score += WINDOW_VALUES[mine] * TEMPO;
    else if (mine === 0) score -= WINDOW_VALUES[theirs];
  }
  return score;
}

// 1手の評価が高い順の候補（上位 limit 個）
function orderedMoves(board: Board, color: Color, limit: number): number[] {
  return candidates(board)
    .map((index) => ({ index, value: moveValue(board, index, color) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
    .map(({ index }) => index);
}

// 止めなければ負ける手（相手の「4」を止める手）は、読む深さを減らさずに読み進める。その回数の上限
const MAX_FORCED_EXTENSIONS = 6;

// 先を読む（ネガマックス＋アルファベータ）。color の番で、color から見た評価を返す
function search(
  board: Board,
  color: Color,
  depth: number,
  alpha: number,
  beta: number,
  width: number,
  extensions: number,
): number {
  // 次の1手で5つ並べられるなら勝ち
  if (winningCells(board, color).size > 0) return WIN_SCORE + depth;
  const threats = winningCells(board, opponentOf(color));
  // 相手の勝ちが2か所あると、両方は止められない
  if (threats.size >= 2) return -(WIN_SCORE + depth);
  const forced = threats.size === 1 && extensions > 0;
  if (depth <= 0 && !forced) return evaluate(board, color);
  const moves = threats.size === 1 ? [...threats] : orderedMoves(board, color, width);
  if (moves.length === 0) return 0;
  let best = -Infinity;
  for (const index of moves) {
    board[index] = color;
    const score = forced
      ? -search(board, opponentOf(color), depth, -beta, -alpha, width, extensions - 1)
      : -search(board, opponentOf(color), depth - 1, -beta, -alpha, width, extensions);
    board[index] = 0;
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

function pickWithin(scored: { index: number; value: number }[], margin: number, random: () => number): number {
  const best = scored[0].value;
  const good = scored.filter((move) => move.value >= best - margin);
  return good[Math.floor(random() * good.length)].index;
}

// CPU の手を決める
export function chooseMove(board: Board, color: Color, opponent: Opponent, random: () => number = Math.random): number {
  const moves = candidates(board);
  const scored = moves
    .map((index) => ({ index, value: moveValue(board, index, color, opponent.attack, opponent.defense) }))
    .sort((a, b) => b.value - a.value);

  // 勝てる手は必ず打つ
  if (scored[0].value >= WIN_SCORE) return scored[0].index;
  // 相手があと1つで勝つ（4つ並んでいる）なら止める（いちばん弱い相手は、ときどき見落とす）
  const [block] = winningCells(board, opponentOf(color));
  if (block !== undefined && random() >= opponent.missBlockRate) return block;

  if (random() < opponent.randomRate) {
    const top = scored.slice(0, 6);
    return top[Math.floor(random() * top.length)].index;
  }
  if (opponent.depth <= 1) return pickWithin(scored, opponent.margin, random);

  const work = board.slice();
  const searched = scored.slice(0, opponent.width).map(({ index }) => {
    work[index] = color;
    const value = -search(
      work,
      opponentOf(color),
      opponent.depth - 1,
      -Infinity,
      Infinity,
      opponent.width,
      MAX_FORCED_EXTENSIONS,
    );
    work[index] = 0;
    return { index, value };
  });
  searched.sort((a, b) => b.value - a.value);
  return pickWithin(searched, opponent.margin, random);
}
