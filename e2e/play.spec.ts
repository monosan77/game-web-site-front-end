import { expect, test } from "@playwright/test";
import { playSnakeToScore, playSnakeToZero, restartSnake } from "./helpers/snake";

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

  // スネークを、餌を1つ食べてから壁にぶつけて終わらせる
  await playSnakeToScore(page);

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });
  const nameInput = result.getByRole("textbox", { name: "ランキングに登録しますか？" });
  await expect(nameInput).toHaveValue("");
  await expect(result.getByRole("button", { name: "ランキングに登録する" })).toBeDisabled();
  await expect(result.getByRole("button", { name: "登録しない" })).toBeVisible();

  // 使えない名前は、理由を出して登録しない
  await nameInput.fill("admin");
  await result.getByRole("button", { name: "ランキングに登録する" }).click();
  await expect(result.getByText("この名前は使えません。別の名前にしてください")).toBeVisible();

  const submit = page.waitForResponse(
    (res) => res.url().endsWith("/api/v1/contents/snake/guest-scores") && res.request().method() === "POST",
  );
  await nameInput.fill(nickname);
  await result.getByRole("button", { name: "ランキングに登録する" }).click();
  expect((await submit).status()).toBe(200);
  await expect(result.getByText(/現在\s*[\d,]+\s*位/)).toBeVisible();

  // もう一度遊んでゲームオーバーになると、前回の名前が入っている。「登録しない」を選ぶと入力欄が消える
  await result.getByRole("button", { name: "もう一度遊ぶ" }).click();
  await restartSnake(page);
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(nameInput).toHaveValue(nickname);
  await result.getByRole("button", { name: "登録しない" }).click();
  await expect(nameInput).toHaveCount(0);
});

test("リザルトから結果を共有でき、次のゲームをすぐに始められる", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await playSnakeToScore(page);

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });

  // X の投稿画面のリンクに、ゲームの名前・点・詳細画面の URL が入っている
  const href = await result.getByRole("link", { name: "X でシェア" }).getAttribute("href");
  const post = new URL(href!);
  expect(post.origin).toBe("https://x.com");
  expect(post.searchParams.get("text")).toMatch(/「スネーク」で [\d,]+ 点！/);
  expect(post.searchParams.get("url")).toMatch(/^https:\/\/pikopla\.com\/contents\/snake\?utm_source=/);

  await result.getByRole("button", { name: "結果をコピー" }).click();
  await expect(result.getByRole("button", { name: "コピーしました" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("「スネーク」で");

  // 次のゲームは3つで、今のゲームは入らない。押すと、そのままプレイ画面が開く
  const next = result.getByRole("region", { name: "次に遊ぶゲーム" }).getByRole("link");
  await expect(next).toHaveCount(3);
  const paths = await next.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(new Set(paths).size).toBe(3);
  expect(paths).not.toContain("/play/snake");
  await next.first().click();
  await expect(page).toHaveURL(new RegExp(`${paths[0]}$`));
  await expect(result).toHaveCount(0);
  await expect(page.getByTestId("game-body")).toBeVisible();
});

test("ログインしていないとき、0点ならランキングに登録する欄を出さない", async ({ page }) => {
  await playSnakeToZero(page);

  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(result.getByText("0点はランキングに登録されません")).toBeVisible();
  await expect(result.getByRole("textbox", { name: "ランキングに登録しますか？" })).toHaveCount(0);
  await expect(result.getByRole("link", { name: "X でシェア" })).toHaveCount(0);
});

test("リザルトに自己ベストとの差が出て、詳細画面にも自己ベストが出る（ログインなし）", async ({ page }) => {
  // まだ遊んでいないゲームの詳細画面には出さない
  await page.goto("/contents/snake");
  await expect(page.getByRole("link", { name: "プレイ開始" })).toBeVisible();
  await expect(page.getByTestId("personal-best")).toHaveCount(0);

  await playSnakeToScore(page);
  const result = page.getByRole("dialog", { name: "ゲームオーバー" });
  await expect(result.getByText("はじめての記録！")).toBeVisible({ timeout: 15_000 });
  const score = await page.evaluate(() => Number(localStorage.getItem("playhub:best-score:snake")));
  expect(score).toBeGreaterThan(0);

  // このブラウザの記録を書き換えて、更新したときと、届かなかったときを確かめる
  const replayWithBest = async (best: number) => {
    await page.evaluate((value) => localStorage.setItem("playhub:best-score:snake", String(value)), best);
    await playSnakeToScore(page);
  };
  await replayWithBest(score - 1);
  await expect(result.getByText("ベストスコア更新！")).toBeVisible({ timeout: 15_000 });
  await expect(result.getByText(/前のベスト [\d,]+ 点から \+1 点/)).toBeVisible();

  await replayWithBest(score + 1200);
  await expect(result.getByText(/自己ベスト [\d,]+ 点まで、あと 1,200 点/)).toBeVisible({ timeout: 15_000 });

  await page.goto("/contents/snake");
  const best = page.getByTestId("personal-best").filter({ visible: true });
  await expect(best).toContainText(`${(score + 1200).toLocaleString()} 点`);
});
