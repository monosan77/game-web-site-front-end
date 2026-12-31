import type { Point } from "@/app/play/[slug]/_games/outpost/logic";

// 戦場の見る場所と拡大。盤全体が収まる大きさの絵（1倍）を思い浮かべ、そのどこを、何倍で見ているかを持つ。
// 画面の部品に隠れない範囲（safe）を基準にし、盤が画面から離れすぎないように止める
export type Box = { left: number; top: number; right: number; bottom: number };

// 1マスの、見やすく押しやすい大きさ（px）。はじめはこの大きさまで拡大する
const COMFORTABLE_CELL = 54;
const MAX_START_ZOOM = 1.7;
export const MAX_ZOOM = 2.4;
// 盤の端を、画面のふちからここまで離せる（px）
const SLACK = 18;
// 指を離したあと、すべり続ける時間の目安（秒）と、つまみ・自動の動きが目標に近づく速さ
const GLIDE = 0.22;
const EASE = 9;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function createView() {
  let board: Box = { left: 0, top: 0, right: 1, bottom: 1 };
  let safe: Box = board;
  let startZoom = 1;
  let ready = false;
  // 見ている場所（1倍の絵の px）が、safe のまんなかに来る
  let now = { x: 0, y: 0, zoom: 1 };
  let goal: typeof now | null = null;
  let speed = { x: 0, y: 0 };

  const hold = (value: number, low: number, high: number, room: number, zoom: number) => {
    const half = room / 2 / zoom;
    if (high - low <= half * 2) return (low + high) / 2;
    return clamp(value, low + half - SLACK / zoom, high - half + SLACK / zoom);
  };
  const limit = ({ x, y, zoom }: typeof now) => {
    const z = clamp(zoom, 1, MAX_ZOOM);
    return {
      x: hold(x, board.left, board.right, safe.right - safe.left, z),
      y: hold(y, board.top, board.bottom, safe.bottom - safe.top, z),
      zoom: z,
    };
  };
  const middle = () => ({ x: (safe.left + safe.right) / 2, y: (safe.top + safe.bottom) / 2 });
  const stop = () => {
    goal = null;
    speed = { x: 0, y: 0 };
  };

  return {
    // 画面の大きさが変わったとき。見ていた場所（盤の中の割合）はそのままにする
    resize(nextBoard: Box, nextSafe: Box, cell: number, focus: Point) {
      const at = ready
        ? {
            x: (now.x - board.left) / (board.right - board.left),
            y: (now.y - board.top) / (board.bottom - board.top),
          }
        : null;
      const wide = ready && now.zoom <= 1.01;
      board = nextBoard;
      safe = nextSafe;
      startZoom = clamp(COMFORTABLE_CELL / cell, 1, MAX_START_ZOOM);
      stop();
      now = limit(
        at
          ? {
              x: board.left + at.x * (board.right - board.left),
              y: board.top + at.y * (board.bottom - board.top),
              zoom: wide ? 1 : Math.max(now.zoom, 1),
            }
          : { ...focus, zoom: startZoom },
      );
      ready = true;
    },
    // 絵の左上が、画面の左上からどれだけずれているか（拡大したあとの px）
    offset: () => ({ x: now.x * now.zoom - middle().x, y: now.y * now.zoom - middle().y, zoom: now.zoom }),
    toPicture: ({ x, y }: Point): Point => ({
      x: (x - middle().x) / now.zoom + now.x,
      y: (y - middle().y) / now.zoom + now.y,
    }),
    safe: () => safe,
    // 拡大しているか（全体が見えていないか）
    isClose: () => (goal ?? now).zoom > 1.01,
    // 拡大と全体の切りかえに意味があるか（PC などの広い画面では、はじめから全体が見える）
    canSwitch: () => startZoom > 1.05,
    stop,
    panBy(dx: number, dy: number) {
      stop();
      now = limit({ x: now.x - dx / now.zoom, y: now.y - dy / now.zoom, zoom: now.zoom });
    },
    // 指を離したときの速さ（px/秒）で、少しすべらせる
    glide(vx: number, vy: number) {
      goal = null;
      speed = { x: vx, y: vy };
    },
    // 画面の (x, y) の場所を動かさずに、拡大・縮小する
    zoomAt(rate: number, at: Point) {
      stop();
      const zoom = clamp(now.zoom * rate, 1, MAX_ZOOM);
      const [dx, dy] = [at.x - middle().x, at.y - middle().y];
      now = limit({
        x: now.x + dx / now.zoom - dx / zoom,
        y: now.y + dy / now.zoom - dy / zoom,
        zoom,
      });
    },
    toggle() {
      const close = (goal ?? now).zoom > 1.01;
      stop();
      goal = limit({ x: now.x, y: now.y, zoom: close ? 1 : Math.max(startZoom, 1.35) });
    },
    // 画面の (x, y) が見えるところまで、なめらかに動かす
    reveal({ x, y }: Point, margin: number) {
      const dx = Math.min(0, x - safe.left - margin) + Math.max(0, x - safe.right + margin);
      const dy = Math.min(0, y - safe.top - margin) + Math.max(0, y - safe.bottom + margin);
      if (dx === 0 && dy === 0) return;
      stop();
      goal = limit({ x: now.x + dx / now.zoom, y: now.y + dy / now.zoom, zoom: now.zoom });
    },
    // 動きを進める。動いているあいだは true
    step(delta: number) {
      if (goal) {
        const rate = 1 - Math.exp(-delta * EASE);
        const next = {
          x: now.x + (goal.x - now.x) * rate,
          y: now.y + (goal.y - now.y) * rate,
          zoom: now.zoom + (goal.zoom - now.zoom) * rate,
        };
        const near =
          Math.abs(goal.x - next.x) + Math.abs(goal.y - next.y) < 0.4 && Math.abs(goal.zoom - next.zoom) < 0.002;
        now = near ? goal : next;
        if (near) goal = null;
        return true;
      }
      if (Math.hypot(speed.x, speed.y) < 12) return false;
      const before = now;
      now = limit({ x: now.x - (speed.x * delta) / now.zoom, y: now.y - (speed.y * delta) / now.zoom, zoom: now.zoom });
      const fade = Math.exp(-delta / GLIDE);
      speed = { x: speed.x * fade, y: speed.y * fade };
      if (before.x === now.x && before.y === now.y) speed = { x: 0, y: 0 };
      return true;
    },
  };
}
