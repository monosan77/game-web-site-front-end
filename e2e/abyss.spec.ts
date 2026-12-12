import { expect, test } from "@playwright/test";

// 開発中の大きめの新作「深淵の墓標」の入口のページ（/abyss）とゲームの画面（/abyss/play）。
// contents にはまだ登録していないため、back-end のデータには頼らない

test("入口のページから「潜る」で全画面のゲームの画面が開く", async ({ page }) => {
  await page.goto("/abyss");

  await expect(page.getByRole("heading", { level: 1, name: "深淵の墓標" })).toBeVisible();
  await expect(page.getByText(/今週の深淵\s+\d+\/\d+〜\d+\/\d+/)).toBeVisible();
  // 入口のページはサイトのヘッダー（検索欄）を出す
  await expect(page.getByPlaceholder("ゲーム・ツールを検索...")).toBeVisible();

  // 「潜る」は一番上と、ページの終わりの2か所にある
  await page.getByRole("link", { name: "潜る" }).first().click();

  await expect(page).toHaveURL(/\/abyss\/play$/);
  await expect(page.locator("#abyss-app canvas")).toBeVisible();
  // ゲームの画面は全画面（サイトのヘッダーを出さない）
  await expect(page.getByPlaceholder("ゲーム・ツールを検索...")).toHaveCount(0);
});

test("ゲームの画面はスタート画面から始まり、Enter で拠点に入る", async ({ page }) => {
  await page.goto("/abyss/play");

  // 保存がないので「続きから」ではなく「はじめる」
  const start = page.getByRole("button", { name: /はじめる/ });
  await expect(start).toBeFocused();
  await expect(page.getByRole("button", { name: "設定" })).toBeVisible();

  // 設定を開き、Esc でメニューに戻る
  await page.getByRole("button", { name: "設定" }).click();
  await expect(page.getByRole("heading", { name: "設定" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Enter で拠点に入る。同じ Enter で、拠点からすぐ潜ってしまわない
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeVisible();
  await expect(start).toHaveCount(0);
});

test.describe("スマホの幅", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("「潜る」の代わりに「PC で遊べます」と URL のコピーを出す", async ({ page }) => {
    await page.goto("/abyss");

    await expect(page.getByText("PC で遊べます")).toBeVisible();
    await expect(page.getByRole("button", { name: "このページの URL をコピー" })).toBeVisible();
    await expect(page.getByRole("link", { name: "潜る" })).toHaveCount(0);
  });
});
