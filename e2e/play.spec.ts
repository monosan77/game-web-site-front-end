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

test("ログインしていなくても、ゲームオーバーで名前を入れるとランキングに登録でき、次は名前が入っている", async ({
  page,
}) => {
  // 開発用の DB にはテストのたびにスコアが増えるため、名前で見分ける
  const nickname = `ゲスト${Date.now() % 100_000}`;

  // スネークは矢印キーで始まり、上に進み続けると数秒で壁にぶつかってゲームオーバーになる
  await page.goto("/play/snake");
  await expect(page.getByText("難易度を選んでスタート")).toBeVisible();
  await page.keyboard.press("ArrowUp");

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });
  const nameInput = result.getByRole("textbox", { name: "ランキングに登録しますか？" });
  await expect(nameInput).toHaveValue("");
  await expect(result.getByRole("button", { name: "ランキングに登録する" })).toBeDisabled();
  await expect(result.getByRole("button", { name: "登録しない" })).toBeVisible();

  const submit = page.waitForResponse(
    (res) => res.url().endsWith("/api/v1/contents/snake/guest-scores") && res.request().method() === "POST",
  );
  await nameInput.fill(nickname);
  await result.getByRole("button", { name: "ランキングに登録する" }).click();
  expect((await submit).status()).toBe(200);
  await expect(result.getByText(/現在\s*[\d,]+\s*位/)).toBeVisible();

  // もう一度遊んでゲームオーバーになると、前回の名前が入っている。「登録しない」を選ぶと入力欄が消える
  await result.getByRole("button", { name: "もう一度遊ぶ" }).click();
  await expect(page.getByText("難易度を選んでスタート")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(nameInput).toHaveValue(nickname);
  await result.getByRole("button", { name: "登録しない" }).click();
  await expect(nameInput).toHaveCount(0);
});
