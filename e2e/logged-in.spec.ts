import { expect, test } from "@playwright/test";
import { registerAndLogin } from "./helpers/auth";
import { playSnakeToScore, playSnakeToZero, restartSnake } from "./helpers/snake";

// ログインしたときだけ使える機能（スコアの登録・お気に入り・プロフィールの編集）

test("ゲームオーバーになるとスコアが登録され、順位が出て、マイランキングに載る", async ({ page }) => {
  await registerAndLogin(page.request, "score");

  // スネークを、餌を1つ食べてから壁にぶつけて終わらせる
  await playSnakeToScore(page);

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(result.getByText(/現在\s*[\d,]+\s*位/)).toBeVisible();
  await expect(result.getByText("はじめての記録！")).toBeVisible();

  // もう一度遊ぶと、今登録した記録と比べる
  await result.getByRole("button", { name: "もう一度遊ぶ" }).click();
  await restartSnake(page);
  await expect(result.getByText("自己ベストと同じ点！")).toBeVisible({ timeout: 15_000 });

  // マイランキングに、遊んだゲームと順位が出る
  await page.goto("/profile");
  await page.getByRole("tab", { name: "マイランキング" }).click();
  await expect(page.getByRole("tabpanel").getByText("スネーク")).toBeVisible();
  await expect(page.getByRole("tabpanel").getByText(/[\d,]+位/)).toBeVisible();

  // 詳細画面のプレイ開始の近くに、自己ベストと順位が出る
  await page.goto("/contents/snake");
  const best = page.getByTestId("personal-best").filter({ visible: true });
  await expect(best).toHaveText(/自己ベスト[\d,]+ 点[\d,]+ 位/);
});

test("0点のときはランキングに登録しない", async ({ page }) => {
  await registerAndLogin(page.request, "zero");
  await playSnakeToZero(page);

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(result.getByText("0点はランキングに登録されません")).toBeVisible();
});

test("詳細画面でお気に入りに追加すると、お気に入りの一覧に出て、解除すると消える", async ({ page }) => {
  await registerAndLogin(page.request, "favorite");

  // 詳細画面のお気に入りのボタン（関連ゲームのカードにも同じ名前のハートのボタンがあるため、文字の書かれたものに絞る）
  const favoriteButton = (label: string) => page.getByRole("button", { name: label }).filter({ hasText: label });

  await page.goto("/contents/2048");
  await favoriteButton("お気に入りに追加").click();
  await expect(favoriteButton("お気に入り登録済み")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: "2048をプレイ" })).toBeVisible();

  await page.goto("/contents/2048");
  await favoriteButton("お気に入り登録済み").click();
  await expect(favoriteButton("お気に入りに追加")).toHaveAttribute("aria-pressed", "false");

  await page.goto("/favorites");
  await expect(page.getByText("お気に入りはまだありません")).toBeVisible();
});

test("プロフィールのニックネームと自己紹介を編集でき、開き直しても残る", async ({ page }) => {
  const { nickname } = await registerAndLogin(page.request, "profile");
  const newNickname = `${nickname}-編集後`;

  await page.goto("/profile");
  await expect(page.getByText(nickname).first()).toBeVisible();
  await page.getByRole("button", { name: "編集" }).click();
  await page.getByLabel("ニックネーム").fill(newNickname);
  await page.getByLabel("自己紹介").fill("E2E テストで書いた自己紹介です");
  await page.getByRole("button", { name: "保存" }).click();

  await expect(page.getByText(newNickname).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText(newNickname).first()).toBeVisible();
  await expect(page.getByText("E2E テストで書いた自己紹介です")).toBeVisible();
});
