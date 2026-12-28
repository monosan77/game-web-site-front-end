import { expect, test } from "@playwright/test";

// 大きめの新作「深淵の墓標」の入口のページ（/abyss）とゲームの画面（/abyss/play）。
// contents には下書きで登録している（/contents/abyss・/play/abyss は専用のページへ転送する）。back-end のデータには頼らない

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

test("潜っている間に Esc で一時停止し、設定を開いて、Esc でゲームに戻る", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる/ }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeVisible();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeHidden();

  await page.keyboard.press("Escape");
  const resume = page.getByRole("button", { name: /続ける/ });
  await expect(resume).toBeFocused();
  await page.getByRole("button", { name: "設定" }).click();
  await expect(page.getByLabel("効果音の音量")).toBeVisible();

  // 設定 → メニュー → ゲーム
  await page.keyboard.press("Escape");
  await expect(resume).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(resume).toHaveCount(0);
});

test("一時停止から拠点に戻るときは、拾った物がなくなることを確かめてから戻る", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeHidden();

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "拠点に戻る" }).click();
  await expect(page.getByRole("heading", { name: "拠点に戻りますか？" })).toBeVisible();
  // うっかり Enter で戻らないよう「やめる」が選ばれている
  await expect(page.getByRole("button", { name: /やめる/ })).toBeFocused();
  await page.getByRole("button", { name: "なくして拠点に戻る" }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeVisible();
});

test("拠点の「スタート画面へ」でスタート画面に戻り、「続きから」で拠点に戻る", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる/ }).click();
  await page.getByRole("button", { name: "スタート画面へ" }).click();

  // 拠点で保存しているので「続きから」になる
  const cont = page.getByRole("button", { name: /続きから/ });
  await expect(cont).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeVisible();
  await expect(cont).toHaveCount(0);
});

test("拠点で武器を強化すると +1 になり、強化の結果が出る", async ({ page }) => {
  await page.goto("/abyss/play");
  // 持ち帰った金がある保存にしておく
  await page.evaluate(() => localStorage.setItem("pikopla-abyss-v1", JSON.stringify({ bank: 1000 })));
  await page.reload();
  await page.getByRole("button", { name: /続きから/ }).click();
  await page.getByRole("tab", { name: /武器/ }).click();
  await page.getByRole("button", { name: /強化する.*\+0 → \+1/ }).click();
  await expect(page.getByRole("status")).toContainText("+1");
  await expect(page.locator(".wcard .nm").first()).toHaveText("錆びた剣 +1");
});

test("潜り始めた階の祭壇で祝福を1つ選ぶと、HUD と持ち物の「祝福」タブに出る", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  await expect(page.locator("#prompt")).toContainText("祭壇に祈る");
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "祭壇" })).toBeVisible();
  await expect(page.locator(".bcard")).toHaveCount(3);
  await page.keyboard.press("1");
  await expect(page.locator("#hBless")).toContainText("祝福");
  // 持ち物を開き、右の矢印で「祝福」タブに切り替える
  await page.keyboard.press("i");
  await expect(page.getByRole("tab", { name: /武器・道具/ })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /祝福/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".blist:not(.reso) li")).toHaveCount(1);
});

test("行商人で回復薬を買うと、売り切れになり回復薬が1本増える（確認用のキーで出す）", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.evaluate(() =>
    localStorage.setItem("pikopla-abyss-v1", JSON.stringify({ debug: true, cheats: { keys: true } })),
  );
  await page.reload();
  await page.getByRole("button", { name: /続きから/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  // 潜り始めた階の祭壇を先に使い、Y で金 +500、V で行商人を出す
  await page.keyboard.press("e");
  await page.keyboard.press("1");
  await page.keyboard.press("y");
  await page.keyboard.press("v");
  await expect(page.locator("#prompt")).toContainText("行商人と話す");
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "行商人" })).toBeVisible();
  await expect(page.locator(".sgood")).toHaveCount(4);
  // 祭壇の祝福はランダムで、「薬師」（回復薬 +1）のこともあるので、買う前の本数から1本増えるかを見る
  const before = parseInt((await page.locator("#hPot").textContent()) ?? "0", 10);
  await page.keyboard.press("1");
  await expect(page.locator(".sgood").first()).toContainText("売り切れ");
  await expect(page.locator("#hPot")).toHaveText(`${before + 1}/10`);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "行商人" })).toBeHidden();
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

test("詳細とプレイのパスは、専用の入口のページとゲームの画面へ転送する", async ({ page }) => {
  await page.goto("/contents/abyss");
  await expect(page).toHaveURL(/\/abyss$/);
  await page.goto("/play/abyss");
  await expect(page).toHaveURL(/\/abyss\/play$/);
});

test("拠点の「見た目」で墓標に刻む名前を決める。使えない言葉はサーバーで弾く", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる|続きから/ }).click();
  await page.getByRole("tab", { name: "見た目" }).click();
  const name = page.getByRole("textbox", { name: "墓標に刻む名前" });
  await name.fill("ばか");
  await page.getByRole("button", { name: "決める" }).click();
  await expect(page.locator(".namenote")).toHaveText("この名前は使えません。別の名前にしてください");
  await name.fill("テストの冒険者");
  await name.press("Enter");
  await expect(page.locator(".namenote")).toContainText("「テストの冒険者」に決めた");
});

test("初めて潜ると歩き方と攻撃のヒントが出て、次からは出ない", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /はじめる/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();

  const tip = page.locator("#tip");
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("歩く");

  // 開き直して潜っても、同じヒントは出ない
  await page.reload();
  await page.getByRole("button", { name: /続きから|はじめる/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeHidden();
  await page.waitForTimeout(500);
  await expect(tip).toBeHidden();
});

test("ヒントを足す前から遊んでいる人には、ヒントを出さない", async ({ page }) => {
  // ヒントの記録（tips）がなく、潜ったことがある保存
  await page.addInitScript(() => {
    if (!localStorage.getItem("pikopla-abyss-v1"))
      localStorage.setItem("pikopla-abyss-v1", JSON.stringify({ runs: 3 }));
  });
  await page.goto("/abyss/play");
  await page.getByRole("button", { name: /続きから|はじめる/ }).click();
  await page.getByRole("button", { name: /地下1階から潜る/ }).click();
  await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeHidden();
  await page.waitForTimeout(500);
  await expect(page.locator("#tip")).toBeHidden();
});

test("倉庫の武器を複数選んで、まとめて売れる（確認してから売る）", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.evaluate(() => localStorage.setItem("pikopla-abyss-v1", JSON.stringify({ debug: true, runs: 1 })));
  await page.reload();
  await page.getByRole("button", { name: /続きから/ }).click();
  // 確認用モードで、倉庫を見本の武器19本にする
  await page.getByRole("button", { name: /倉庫を見本の武器19本にする/ }).click();
  await page.getByRole("tab", { name: /武器・倉庫/ }).click();
  await expect(page.getByRole("heading", { name: /倉庫（19／/ })).toBeVisible();
  const bank = async () => Number(await page.locator(".bankbox .big").textContent());
  const before = await bank();

  await page.getByRole("button", { name: "まとめて売る" }).click();
  const rows = page.locator('#panel button[data-a="spick"]');
  await rows.nth(0).click();
  await rows.nth(1).click();
  await rows.nth(1).click();
  await rows.nth(2).click();
  await expect(rows.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(rows.nth(1)).toHaveAttribute("aria-pressed", "false");

  // 売る前に確認が出る。「やめる」なら売らない
  await page.getByRole("button", { name: /2 本を売る/ }).click();
  await page.getByRole("button", { name: "やめる", exact: true }).click();
  await expect(page.getByRole("heading", { name: /倉庫（19／/ })).toBeVisible();

  await page.getByRole("button", { name: /2 本を売る/ }).click();
  await page.getByRole("alertdialog", { name: "売る前の確認" }).getByRole("button", { name: "売る" }).click();
  await expect(page.getByRole("heading", { name: /倉庫（17／/ })).toBeVisible();
  expect(await bank()).toBeGreaterThan(before);
});

test("倉庫の下のほうの武器を選んでも、一覧のスクロールの位置が一番上に戻らない", async ({ page }) => {
  await page.goto("/abyss/play");
  await page.evaluate(() => localStorage.setItem("pikopla-abyss-v1", JSON.stringify({ debug: true, runs: 1 })));
  await page.reload();
  await page.getByRole("button", { name: /続きから/ }).click();
  await page.getByRole("button", { name: /倉庫を見本の武器19本にする/ }).click();
  await page.getByRole("tab", { name: /武器・倉庫/ }).click();
  await page.getByRole("button", { name: "まとめて売る" }).click();

  const list = page.locator("#panel .wlist");
  const rows = page.locator('#panel button[data-a="spick"]');
  await rows.last().scrollIntoViewIfNeeded();
  const top = await list.evaluate((el) => el.scrollTop);
  expect(top).toBeGreaterThan(0);
  await rows.last().click();
  await expect(rows.last()).toHaveAttribute("aria-pressed", "true");
  expect(await list.evaluate((el) => el.scrollTop)).toBe(top);
});

test("ゲームの画面を開くと、プレイ回数を1回だけ数える", async ({ page }) => {
  const plays: number[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith("/api/v1/contents/abyss/plays")) plays.push(response.status());
  });

  await page.goto("/abyss/play");
  await expect(page.getByRole("button", { name: /はじめる/ })).toBeVisible();
  await expect.poll(() => plays).toEqual([204]);
  await page.waitForTimeout(500);
  expect(plays).toEqual([204]);
});
