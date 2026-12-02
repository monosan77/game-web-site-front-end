import { expect, test } from "@playwright/test";

test("ホームにゲームとツールが表示され、カードから詳細画面へ移動できる", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "おすすめゲーム" })).toBeVisible();
  const newGames = page.locator("section").filter({ has: page.getByRole("heading", { name: "新着ゲーム" }) });
  await expect(newGames.getByRole("link", { name: /をプレイ$/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "新着ツール" })).toBeVisible();

  // 新着ゲームの1枚目のタイトルを押すと、そのゲームの詳細画面が開く
  const firstTitle = newGames.getByRole("heading", { level: 3 }).first().getByRole("link");
  const title = await firstTitle.innerText();
  await firstTitle.click();

  await expect(page).toHaveURL(/\/contents\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

test("「もっと見る」からゲーム一覧へ移動できる", async ({ page }) => {
  await page.goto("/");

  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "新着ゲーム" }) })
    .getByRole("link", { name: "もっと見る" })
    .click();

  await expect(page).toHaveURL(/\/contents\?type=GAME$/);
  await expect(page.getByRole("heading", { level: 1, name: "ゲーム一覧" })).toBeVisible();
});
