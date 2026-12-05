import { expect, test } from "@playwright/test";
import { GA_MEASUREMENT_ID } from "../src/constants/site";

// アクセス解析（Google アナリティクス 4）が、本番のドメインでだけ動き、イベントを取りこぼさないことを確かめる。
// GA4 には実際には送らず、送信を成功したことにして中身だけを見る

// playhub-jp.com を、テストで動かしているサーバー（playwright.config.ts の baseURL と同じ localhost:3000）に向ける。
// 127.0.0.1 と書くと、サーバーが IPv6 の ::1 だけで待ち受けている環境（GitHub の CI）でつながらないため、localhost にする。
// ブラウザの起動のしかたの指定は describe の中に書けないため、ファイル全体に効かせる（localhost のテストには影響しない）
test.use({ launchOptions: { args: ["--host-resolver-rules=MAP playhub-jp.com localhost:3000"] } });

test("手元のドメインでは、Google アナリティクスを読み込まない", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (/googletagmanager\.com|google-analytics\.com/.test(request.url())) {
      requests.push(request.url());
    }
  });

  await page.goto("/play/2048");
  await expect(page.getByRole("heading", { level: 1, name: "2048" })).toBeVisible();
  await page.waitForTimeout(1000);

  expect(requests).toEqual([]);
});

test.describe("本番のドメインで開いたとき", () => {
  test("ページビューと、ページを開いた直後のイベント（ゲームを開いた）が送られる", async ({ page }) => {
    const events: { tid: string | null; name: string | null; slug: string | null }[] = [];
    await page.route(/\/g\/collect/, (route) => {
      const url = new URL(route.request().url());
      const lines = [url.search.slice(1), ...(route.request().postData() ?? "").split("\n")];
      for (const line of lines) {
        const params = new URLSearchParams(line);
        if (params.get("en")) {
          events.push({
            tid: url.searchParams.get("tid"),
            name: params.get("en"),
            slug: params.get("ep.content_slug"),
          });
        }
      }
      return route.fulfill({ status: 204 });
    });

    await page.goto("http://playhub-jp.com/play/2048");

    await expect.poll(() => events.map((e) => e.name)).toEqual(expect.arrayContaining(["page_view", "play_content"]));
    expect(events.every((e) => e.tid === GA_MEASUREMENT_ID)).toBe(true);
    expect(events.find((e) => e.name === "play_content")?.slug).toBe("2048");
  });
});
