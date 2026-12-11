import { expect, test } from "@playwright/test";

test("ゲーム一覧でキーワード検索すると、結果が絞り込まれる", async ({ page }) => {
  await page.goto("/contents?type=GAME");
  await expect(page.getByRole("heading", { level: 1, name: "ゲーム一覧" })).toBeVisible();
  // 1ページ（20件）に出るゲームは、ゲームを公開するたびに入れかわるため、特定のゲームではなく一覧が出たことを確かめる
  await expect(page.getByRole("link", { name: /をプレイ$/ }).first()).toBeVisible();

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

test("一覧の種類や並び順を切り替えると、取得中はすぐにタブが切り替わってスケルトンが出る", async ({ page }) => {
  await page.goto("/contents");
  await expect(page.getByRole("link", { name: /をプレイ$|を開く$/ }).first()).toBeVisible();

  // 切り替えたときの一覧の取得（RSC のリクエスト）を止めておき、取得中の表示を確かめてから流す
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/contents?**", async (route) => {
    const headers = route.request().headers();
    if (headers["rsc"] && !headers["next-router-prefetch"]) {
      await gate;
    }
    await route.continue();
  });

  const typeTabs = page.getByRole("navigation", { name: "種類で絞り込み" });
  await typeTabs.getByRole("link", { name: "ゲーム" }).click();

  // 取得中: 見出しとタブは移動先の状態になり、件数と一覧はスケルトン
  await expect(page.getByRole("heading", { level: 1, name: "ゲーム一覧" })).toBeVisible();
  await expect(typeTabs.getByRole("link", { name: "ゲーム" })).toHaveAttribute("aria-current", "page");
  const skeleton = page.getByRole("status", { name: "一覧を読み込み中" });
  await expect(skeleton).toBeVisible();

  release();

  // 取得後: 一覧が表示される
  await expect(skeleton).toBeHidden();
  await expect(page).toHaveURL(/\/contents\?type=GAME$/);
  await expect(page.getByText(/\d+ 件のゲーム/)).toBeVisible();
  await expect(page.getByRole("link", { name: /をプレイ$/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /を開く$/ })).toHaveCount(0);
});
