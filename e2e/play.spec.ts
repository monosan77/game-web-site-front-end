import { expect, test } from "@playwright/test";

test("ゲームの詳細画面にランキングがあり、プレイ開始でゲームが始まる", async ({ page }) => {
  await page.goto("/contents/2048");

  await expect(page.getByRole("heading", { level: 1, name: "2048" })).toBeVisible();
  // ランキングは、読み込みが終わってから、スコアがあれば一覧（見出し「ランキング TOP 100」）、なければ「まだスコアがありません」を出す。
  // DB にスコアがあるかどうかに左右されないよう、どちらかが出ていることを確かめる
  await expect(page.getByLabel("ランキングを読み込み中")).toHaveCount(0);
  await expect(
    page
      .getByRole("heading", { name: "ランキング TOP 100" })
      // 「まだスコアがありません」はランキングと上位3位のカードの2か所に出る
      .or(page.getByText("まだスコアがありません"))
      .first(),
  ).toBeVisible();

  // プレイ画面を開くと、プレイ回数を数える API が呼ばれる
  const recordPlay = page.waitForResponse(
    (res) => res.url().endsWith("/api/v1/contents/2048/plays") && res.request().method() === "POST",
  );
  await page.getByRole("link", { name: "プレイ開始" }).click();

  await expect(page).toHaveURL(/\/play\/2048$/);
  expect((await recordPlay).status()).toBe(204);
  await expect(page.getByRole("heading", { level: 1, name: "2048" })).toBeVisible();
  await expect(page.getByText("スコア", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "リスタート" })).toBeVisible();
});

test("ツールの詳細画面から、ツールを開ける", async ({ page }) => {
  await page.goto("/contents/roulette");

  await page.getByRole("link", { name: "ツールを開く" }).click();

  await expect(page).toHaveURL(/\/play\/roulette$/);
  await expect(page.getByRole("button", { name: "プレイを終了して戻る" })).toBeVisible();
});

test("存在しないゲームの詳細画面は 404 になる", async ({ page }) => {
  const response = await page.goto("/contents/no-such-game");

  expect(response?.status()).toBe(404);
});
