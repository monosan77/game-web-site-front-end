import { COLS, ROWS } from "@/app/play/[slug]/_games/outpost/constants";
import type { Point } from "@/app/play/[slug]/_games/outpost/logic";

// 盤のマスと、3D の場所（1マス = 1。x は右、z は手前、y は高さ）の対応。
// swap は横長の画面（縦と横を入れかえて、盤を寝かせる）
export type Ground = { x: number; z: number };

const MIDDLE = { x: (COLS - 1) / 2, y: (ROWS - 1) / 2 };

export const toGround = ({ x, y }: Point, swap: boolean): Ground =>
  swap ? { x: y - MIDDLE.y, z: x - MIDDLE.x } : { x: x - MIDDLE.x, z: y - MIDDLE.y };
export const toCell = ({ x, z }: Ground, swap: boolean): Point =>
  swap ? { x: z + MIDDLE.x, y: x + MIDDLE.y } : { x: x + MIDDLE.x, y: z + MIDDLE.y };
// 盤の幅と奥行きの半分
export const halfSize = (swap: boolean): Ground => (swap ? { x: ROWS / 2, z: COLS / 2 } : { x: COLS / 2, z: ROWS / 2 });

// 向き（盤の上の x・y）を、縦の軸まわりの角度に直す。形はどれも +z を向いている
export const headingOf = (dir: Point, swap: boolean) => (swap ? Math.atan2(dir.y, dir.x) : Math.atan2(dir.x, dir.y));

// 角度を、近いほうの回り方で rate の割合だけ近づける
export function turnToward(from: number, to: number, rate: number) {
  const rest = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + rest * Math.min(1, rate);
}

// 場所ごとに決まった 0〜1 の値（作り直しても飾りの位置が変わらないように）
export function makeRandom(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}
