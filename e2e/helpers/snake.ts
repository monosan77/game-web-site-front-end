import type { Page } from "@playwright/test";

// スネーク（src/app/play/[slug]/_games/snake/logic.ts）を、決まった点数で終わらせる E2E の部品。
// 餌の場所は Math.random で決まるため、ページを開く前に固定する。
// 盤面は 22×22、蛇は (9,11)〜(7,11) で右向きに始まり、餌は空いているマスを上の行から順に並べたうちの1つになる

// 空いているマス 481 個のうち、260 番目（蛇と同じ行の右端 (21,11)）を選ぶ値
const FOOD_AHEAD = 260.5 / 481;
// 0 番目（左上 (0,0)）を選ぶ値。上に進んでも食べない
const FOOD_TOP_LEFT = 0;

async function play(page: Page, random: number, key: "ArrowRight" | "ArrowUp") {
  // ほかの画面（プロフィールのタブなど）の動きを変えないよう、プレイ画面でだけ固定する
  await page.addInitScript((value) => {
    if (window.location.pathname.startsWith("/play/")) {
      Math.random = () => value;
    }
  }, random);
  await page.goto("/play/snake");
  await page.getByText("難易度を選んでスタート").waitFor();
  await page.keyboard.press(key);
}

// 右に進んで餌を1つ食べてから壁にぶつかる（0 点より大きい点数で終わる）
export function playSnakeToScore(page: Page) {
  return play(page, FOOD_AHEAD, "ArrowRight");
}

// 上に進んで、何も食べずに壁にぶつかる（0 点で終わる）
export function playSnakeToZero(page: Page) {
  return play(page, FOOD_TOP_LEFT, "ArrowUp");
}

// リスタートしたあと、もう一度始める（Math.random は固定したまま）
export async function restartSnake(page: Page, key: "ArrowRight" | "ArrowUp" = "ArrowRight") {
  await page.getByText("難易度を選んでスタート").waitFor();
  await page.keyboard.press(key);
}
