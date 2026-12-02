import { expect, test } from "@playwright/test";

test("ゲーム一覧でキーワード検索すると、結果が絞り込まれる", async ({ page }) => {
  await page.goto("/contents?type=GAME");
  await expect(page.getByRole("heading", { level: 1, name: "ゲーム一覧" })).toBeVisible();
  await expect(page.getByRole("link", { name: "スネークをプレイ" })).toBeVisible();

  await page.getByRole("searchbox", { name: "タイトル・タグで検索" }).fill("2048");
  await page.getByRole("searchbox", { name: "タイトル・タグで検索" }).press("Enter");

  await expect(page).toHaveURL(/keyword=2048/);
  await expect(page.getByText(/「2048」の検索結果：\d+ 件/)).toBeVisible();
  await expect(page.getByRole("link", { name: "2048をプレイ" })).toBeVisible();
  await expect(page.getByRole("link", { name: "スネークをプレイ" })).toBeHidden();
});

test("一致するものがないキーワードでは、何も表示されない", async ({ page }) => {
  await page.goto("/contents?keyword=存在しないゲームのキーワード");

  await expect(page.getByText(/「存在しないゲームのキーワード」の検索結果：0 件/)).toBeVisible();
  await expect(page.getByRole("link", { name: /をプレイ$|を開く$/ })).toHaveCount(0);
});
