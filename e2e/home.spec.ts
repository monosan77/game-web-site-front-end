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

  // 専用のページを持つゲーム（深淵の墓標）は、詳細の代わりに入口のページ（/abyss）が開く
  await expect(page).toHaveURL(/\/(contents\/[^/]+|abyss)$/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

test("「もっと見る」からゲーム一覧へ移動できる", async ({ page }) => {
  await page.goto("/");

  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "新着ゲーム" }) })
    .getByRole("link", { name: "もっと見る" })
    .click();

  await expect(page).toHaveURL(/\/games$/);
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

test.describe("ヒーローのスライダー", () => {
  // 一時停止ボタンが見える PC の幅（lg 以上）
  test.use({ viewport: { width: 1280, height: 800 } });

  test("第七採掘基地と深淵の墓標の1枚からそれぞれの画面へ移れ、点と一時停止で切り替えを操作できる", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "注目のゲーム" });

    // 絵は読み込むたびに A・E・G から1つ選ぶ
    await expect(hero).toHaveAttribute("data-art", /^[AEG]$/);

    // 止めておかないと、確かめている途中で自動で切り替わる
    await hero.getByRole("button", { name: "自動の切り替えを一時停止" }).click();
    await expect(hero.getByRole("button", { name: "自動の切り替えを再開" })).toBeVisible();

    // 最初は第七採掘基地。右に見えている次のスライドを押すと、深淵の墓標へ移る
    await expect(hero.getByRole("heading", { level: 2, name: "第七採掘基地" })).toBeVisible();
    await expect(hero.getByRole("link", { name: "出撃する" })).toHaveAttribute("href", "/play/outpost-defense");
    await hero.getByRole("button", { name: "次へ: 深淵の墓標" }).click();
    await expect(hero.getByRole("heading", { level: 2, name: "深淵の墓標" })).toBeVisible();
    await expect(hero.getByRole("link", { name: "潜る" })).toHaveAttribute("href", "/abyss/play");

    // 点でサイトの紹介へ移ると、深淵の墓標のリンクは押せなくなる（見えている次のスライドの中にある）
    await hero.getByRole("button", { name: "ピコプラ", exact: true }).click();
    await expect(hero.getByRole("button", { name: "ピコプラ", exact: true })).toHaveAttribute("aria-current", "true");
    await expect(hero.getByRole("link", { name: "潜る" })).toHaveCount(0);

    // 最後の次は最初（第七採掘基地）に戻る
    await hero.getByRole("button", { name: "次へ: 第七採掘基地" }).click();
    await expect(hero.getByRole("link", { name: "出撃する" })).toBeVisible();

    await hero.getByRole("button", { name: "深淵の墓標", exact: true }).click();
    await hero.getByRole("link", { name: "遊び方を見る" }).click();
    await expect(page).toHaveURL(/\/abyss$/);
  });
});

test.describe("ヒーローのスライダー（スマホの幅）", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("深淵の墓標を出さず、第七採掘基地とサイトの紹介を点で切り替えられる", async ({ page }) => {
    await page.goto("/");

    const hero = page.getByRole("region", { name: "注目のゲーム" });
    await expect(hero.getByRole("heading", { level: 2, name: "第七採掘基地" })).toBeInViewport();
    await expect(hero.getByRole("link", { name: "出撃する" })).toBeInViewport();

    const siteTitle = page.getByRole("heading", { level: 1, name: /遊んで、学んで、/ });
    await expect(siteTitle).not.toBeInViewport();
    await hero.getByRole("button", { name: "ピコプラ", exact: true }).click();
    await expect(siteTitle).toBeInViewport();
    await expect(hero.getByRole("button", { name: "ピコプラ", exact: true })).toHaveAttribute("aria-current", "true");
    await expect(page.getByPlaceholder("ゲームやツールを検索...").filter({ visible: true })).toBeVisible();
    // ヒーローの1枚は h2。新着ゲームのカード（h3）には深淵の墓標が出てよい
    await expect(page.getByRole("heading", { level: 2, name: "深淵の墓標" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "自動の切り替えを一時停止" })).toHaveCount(0);
  });
});

test("ホームに「ピコプラとは」の紹介文があり、運営者情報へ移動できる", async ({ page }) => {
  await page.goto("/");

  const about = page.locator("section").filter({ has: page.getByRole("heading", { name: "ピコプラとは" }) });
  await expect(about).toContainText("無料で遊べるブラウザゲーム");
  await about.getByRole("link", { name: "ピコプラについて" }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "ピコプラについて" })).toBeVisible();
});

test.describe("ヘッダー", () => {
  // 1024px 以上は横並び。幅に余裕のない 1024〜1280px で、文字が縦に折れていた
  for (const width of [1024, 1100, 1200, 1280]) {
    test(`幅 ${width}px で、文字が折り返さず横にはみ出さない`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const header = page.getByRole("banner");
      await expect(header.getByRole("button", { name: "ログイン" })).toBeVisible();

      for (const name of ["ゲーム", "ツール", "お気に入り", "プロフィール", "ログイン"]) {
        const box = await header.getByText(name, { exact: true }).boundingBox();
        expect(box, name).not.toBeNull();
        // 1行なら 36px。折れると 50px を超える
        expect(box!.height, name).toBeLessThan(45);
        expect(box!.x + box!.width, name).toBeLessThanOrEqual(width);
      }
    });
  }
});
