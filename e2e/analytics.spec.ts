import { expect, test, type Page } from "@playwright/test";
import { GA_MEASUREMENT_ID } from "../src/constants/site";

// アクセス解析（Google アナリティクス 4）が、本番のドメインでだけ動き、イベントを取りこぼさないことを確かめる。
// GA4 には実際には送らず、送信を成功したことにして中身だけを見る

// pikopla.com を、テストで動かしているサーバー（playwright.config.ts の baseURL と同じ localhost:3000）に向ける。
// 127.0.0.1 と書くと、サーバーが IPv6 の ::1 だけで待ち受けている環境（GitHub の CI）でつながらないため、localhost にする。
// ブラウザの起動のしかたの指定は describe の中に書けないため、ファイル全体に効かせる（localhost のテストには影響しない）
test.use({ launchOptions: { args: ["--host-resolver-rules=MAP pikopla.com localhost:3000"] } });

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

type SentEvent = { tid: string | null; name: string | null; params: URLSearchParams };

// GA4 への送信を、送らずに成功したことにして中身をためる
async function collectEvents(page: Page): Promise<SentEvent[]> {
  const events: SentEvent[] = [];
  await page.route(/\/g\/collect/, (route) => {
    const url = new URL(route.request().url());
    // まとめて送るときは、イベントを \r\n で区切る
    const lines = [url.search.slice(1), ...(route.request().postData() ?? "").split(/\r?\n/)];
    for (const line of lines) {
      const params = new URLSearchParams(line);
      if (params.get("en")) {
        events.push({ tid: url.searchParams.get("tid"), name: params.get("en"), params });
      }
    }
    return route.fulfill({ status: 204 });
  });
  return events;
}

test.describe("本番のドメインで開いたとき", () => {
  test("ページビューと、ページを開いた直後のイベント（ゲームを開いた）が送られる", async ({ page }) => {
    const events = await collectEvents(page);

    await page.goto("http://pikopla.com/play/2048");

    await expect.poll(() => events.map((e) => e.name)).toEqual(expect.arrayContaining(["page_view", "play_content"]));
    expect(events.every((e) => e.tid === GA_MEASUREMENT_ID)).toBe(true);
    expect(events.find((e) => e.name === "play_content")?.params.get("ep.content_slug")).toBe("2048");
  });

  test("深淵の墓標で、開いた・潜った・途中でやめたことが送られる", async ({ page }) => {
    const events = await collectEvents(page);

    await page.goto("http://pikopla.com/abyss/play");
    await page.getByRole("button", { name: /はじめる/ }).click();
    await page.getByRole("button", { name: /地下1階から潜る/ }).click();
    await expect(page.getByRole("heading", { name: "地上の拠点" })).toBeHidden();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "拠点に戻る" }).click();
    await page.getByRole("button", { name: "なくして拠点に戻る" }).click();

    // gtag.js はイベントを数秒ためてから、まとめて送ることがある
    await expect
      .poll(() => events.map((e) => e.name), { timeout: 15_000 })
      .toEqual(expect.arrayContaining(["play_content", "abyss_dive", "abyss_run_end"]));
    const find = (name: string) => events.find((e) => e.name === name)?.params;
    expect(find("play_content")?.get("ep.content_slug")).toBe("abyss");
    expect(find("abyss_dive")?.get("epn.start_floor")).toBe("1");
    expect(find("abyss_dive")?.get("epn.run_number")).toBe("1");
    expect(find("abyss_run_end")?.get("ep.result")).toBe("abandon");
  });

  test("?ga=off で開いたブラウザは、次から何も送らず、?ga=on で元に戻る", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      if (/googletagmanager\.com|google-analytics\.com/.test(request.url())) requests.push(request.url());
    });
    await collectEvents(page);

    await page.goto("http://pikopla.com/?ga=off");
    await expect(page.getByText("このブラウザを、アクセス解析から外しました")).toBeVisible();
    // 何も付けずに開いても、外れたまま（知らせは出ない）
    await page.goto("http://pikopla.com/play/2048");
    await expect(page.getByRole("heading", { level: 1, name: "2048" })).toBeVisible();
    await expect(page.getByText(/アクセス解析/)).toHaveCount(0);
    await page.waitForTimeout(1000);
    expect(requests).toEqual([]);

    await page.goto("http://pikopla.com/?ga=on");
    await expect(page.getByText("このブラウザを、アクセス解析に戻しました")).toBeVisible();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
  });
});
