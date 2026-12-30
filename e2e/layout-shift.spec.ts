import { expect, test } from "@playwright/test";

// プレイ画面を開いたときに、本体があとから出て、先に出ていたものがずれないこと（CLS）。
// 本体がすぐ出るゲーム・画面より長くなるゲーム・盤面の大きさを測ってから出すゲームを1つずつ見る
const SLUGS = ["2048", "solitaire", "nikakudori"];
const MAX_SHIFT = 0.01;

// Playwright はスクロールバーを隠すため、出す（PC では、スクロールバーが出たときの横のずれがいちばん大きい）
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

for (const { name, ...viewport } of [
  { name: "PC", width: 1350, height: 940 },
  { name: "スマホ", width: 390, height: 844 },
]) {
  for (const slug of SLUGS) {
    test(`${slug} のプレイ画面を開いたときに、画面がずれない（${name}の幅）`, async ({ page }) => {
      await page.setViewportSize(viewport);
      // 本体の読み込みを少し遅らせ、枠が先に表示される状態にする
      await page.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 150));
        await route.continue();
      });
      await page.addInitScript(() => {
        const store = window as unknown as { shift: number };
        store.shift = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            store.shift += (entry as unknown as { value: number }).value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(`/play/${slug}`);
      await expect(page.getByTestId("game-body").locator(":scope > *").first()).toBeVisible();
      await page.waitForTimeout(500);

      expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(MAX_SHIFT);
      // 本体が出たら、下の操作の説明も出る
      await expect(page.locator('[data-testid="game-body"] + *')).toBeVisible();
    });
  }
}
