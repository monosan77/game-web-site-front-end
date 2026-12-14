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

test("フッターのリンクがすべて開け、「ログイン / 新規登録」でログイン画面が開く", async ({ page, request }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");

  const hrefs = await footer.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
  }

  await footer.getByRole("button", { name: "ログイン / 新規登録" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/terms");
});

test("ホームに「ピコプラとは」の紹介文があり、運営者情報へ移動できる", async ({ page }) => {
  await page.goto("/");

  const about = page.locator("section").filter({ has: page.getByRole("heading", { name: "ピコプラとは" }) });
  await expect(about).toContainText("無料で遊べるブラウザゲーム");
  await about.getByRole("link", { name: "ピコプラについて" }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "ピコプラについて" })).toBeVisible();
});
