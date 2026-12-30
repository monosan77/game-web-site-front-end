import { expect, test } from "@playwright/test";
import type { AxeResults, RunOptions } from "axe-core";

// 文字と背景の明るさの差・見出しの順番・部品の名前などを、axe（Lighthouse の「ユーザー補助」と同じ検査）で確かめる。
// 種類の違う画面を1つずつ見る。色や部品は共通のため、ほかの画面もほぼ同じ結果になる
const PATHS = [
  "/",
  "/games",
  "/tools",
  "/about",
  "/abyss",
  "/contents/2048",
  "/contents/char-counter",
  "/play/2048",
  "/play/solitaire",
  "/play/reversi",
  "/play/char-counter",
];

const VIEWPORTS = [
  { name: "PC", width: 1350, height: 940 },
  { name: "スマホ", width: 390, height: 844 },
];

const OPTIONS: RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
  rules: { "heading-order": { enabled: true } },
  resultTypes: ["violations"],
};

for (const { name, ...viewport } of VIEWPORTS) {
  for (const path of PATHS) {
    test(`${path} に、ユーザー補助の問題がない（${name}の幅）`, async ({ page }) => {
      await page.setViewportSize(viewport);
      // 動いている途中の薄い色で判定しないよう、アニメーションを減らす
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeAttached();
      // ログイン状態の確認が終わり、本体（クライアントで読み込む）が出るまで待つ
      await page.waitForLoadState("networkidle");

      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const problems = await page.evaluate(async (options) => {
        const { axe } = window as unknown as { axe: { run: (o: RunOptions) => Promise<AxeResults> } };
        const { violations } = await axe.run(options);
        return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)} ${n.failureSummary}`));
      }, OPTIONS);
      expect(problems).toEqual([]);
    });
  }
}

test("ログインしていない人がホームを開いても、失敗する通信がない", async ({ page }) => {
  const failed: string[] = [];
  page.on("response", (res) => {
    if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
  });
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("button", { name: "ログイン" })).toBeVisible();
  // 終わらないまま残る通信があると、ここで時間切れになる
  await page.waitForLoadState("networkidle");
  expect(failed).toEqual([]);
});
