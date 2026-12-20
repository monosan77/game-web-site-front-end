import { expect, test, type Page } from "@playwright/test";
import { DEDICATED_PAGES } from "@/constants/routes";
import { SITE_URL } from "../src/constants/site";

// 検索エンジン向けの情報（正規 URL・共有用の情報・構造化データ・サイトマップ）が壊れていないことを確かめる

async function jsonLdTypes(page: Page): Promise<string[]> {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return scripts.map((text) => JSON.parse(text)["@type"]);
}

test("詳細画面に、正規 URL・共有用の画像・構造化データ（ゲーム・パンくず）がある", async ({ page }) => {
  await page.goto("/contents/snake");

  await expect(page).toHaveTitle(/^スネーク.*\| ピコプラ$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_URL}/contents/snake`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/images\/games\/.+\.png$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
  expect(await jsonLdTypes(page)).toEqual(["VideoGame", "BreadcrumbList"]);
});

test("ツールの詳細画面の構造化データは WebApplication で、よくある質問は画面と FAQPage の両方に出る", async ({
  page,
}) => {
  await page.goto("/contents/roulette");

  expect(await jsonLdTypes(page)).toEqual(["WebApplication", "BreadcrumbList", "FAQPage"]);
  const faq = page.locator("section").filter({ has: page.getByRole("heading", { name: "よくある質問" }) });
  await expect(faq).toContainText("どの項目も同じ確率で当たりますか？");
});

test("サイトマップの詳細画面には、更新日（lastmod）が入っている", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toMatch(
    new RegExp(`<loc>${SITE_URL}/contents/roulette</loc>\\s*<lastmod>\\d{4}-\\d{2}-\\d{2}T[^<]+</lastmod>`),
  );
});

test("プレイ画面・検索結果・ログインした人だけのページは、検索結果に載せない", async ({ page }) => {
  for (const path of ["/play/snake", "/contents?keyword=2048", "/favorites", "/profile"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
  }
});

test("検索から来てもらうページ（トップ・一覧・詳細）は検索結果に載せ、robots.txt でクロールを許可する", async ({
  page,
  request,
}) => {
  for (const path of ["/", "/contents", "/games", "/tools", "/contents/snake", "/abyss"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"][content*="noindex"]'), path).toHaveCount(0);
  }

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Allow: \/$/m);
  expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
});

test("登録されているすべてのゲーム・ツールの詳細画面が、サイトマップに載っている", async ({ request }) => {
  const contents = await request.get("/api/v1/contents?size=100");
  expect(contents.ok()).toBeTruthy();
  const slugs = ((await contents.json()) as { contents: { slug: string }[] }).contents.map((c) => c.slug);
  expect(slugs.length).toBeGreaterThan(0);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const slug of slugs) {
    // 専用のページを持つゲーム（深淵の墓標）は、そのページ（/abyss）で載る
    const path = DEDICATED_PAGES[slug]?.detail ?? `/contents/${encodeURIComponent(slug)}`;
    expect(sitemap, slug).toContain(`<loc>${SITE_URL}${path}</loc>`);
  }
});

test("運営者情報・規約・お問い合わせは、フッターからたどれて、サイトマップにも載っている", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "ピコプラについて" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "ピコプラについて" })).toBeVisible();

  // 画面の中で移った直後は、移る前の canonical が残っていることがあるため、直接開いて確かめる（検索エンジンも直接開く）
  await page.goto("/about");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_URL}/about`);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/about", "/privacy", "/terms", "/contact"]) {
    expect(sitemap, path).toContain(`<loc>${SITE_URL}${path}</loc>`);
  }
});

test("以前の一覧の URL（/contents?type=…）は、種類ごとの一覧（/games・/tools）へ恒久的に転送する", async ({
  page,
  request,
}) => {
  const res = await request.get("/contents?type=GAME&sort=popular&page=2", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/games\?sort=popular&page=2$/);

  await page.goto("/contents?type=TOOL");
  await expect(page).toHaveURL(/\/tools$/);
  await expect(page.getByRole("heading", { level: 1, name: "ツール一覧" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_URL}/tools`);
});

test("ゲームの詳細画面は、最初の HTML からランキングが入っている（読み込み中の表示にならない）", async ({
  request,
}) => {
  const html = await (await request.get("/contents/2048")).text();

  expect(html).not.toContain("ランキングを読み込み中");
  // スコアがあればランキングの見出し、なければ「まだスコアがありません」が HTML に入っている
  expect(html).toMatch(/ランキング TOP 100|まだスコアがありません/);
});
