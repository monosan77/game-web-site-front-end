import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { GAME_SLUGS } from "@/app/play/[slug]/_games/registry";
import { TOOL_SLUGS } from "@/app/play/[slug]/_tools/registry";
import { DEDICATED_PAGES } from "@/constants/routes";

// 「すべての」ゲーム・ツールについて、プレイ画面が開けて、操作してもエラーが出ないことを確かめる。
// 対象は、公開しているもの（一覧に出るもの）と、本体（_games / _tools の registry）のあるもの。
// 下書きは一覧に出ないため、本体のある slug は詳細を取りに行って足す。新しいゲーム・ツールのためにテストを書き足す必要はない。
// - 公開しているのに本体がない → 「準備中」になって失敗する（公開する前に front-end をマージする）
// - 本体があるのに contents に登録されていない → 失敗する（back-end に下書きで登録してから front-end をマージする）

type ContentType = "GAME" | "TOOL";
type Content = { slug: string; type: ContentType; title: string };

const PAGE_SIZE = 100;

async function fetchPublishedContents(request: APIRequestContext, type: ContentType): Promise<Content[]> {
  const contents: Content[] = [];
  for (let page = 1; ; page++) {
    const res = await request.get(`/api/v1/contents?type=${type}&size=${PAGE_SIZE}&page=${page}`);
    expect(res.ok(), `コンテンツ一覧を取得できない（${res.status()}）`).toBeTruthy();
    const body = (await res.json()) as { contents: Content[]; pagination: { totalPages: number } };
    contents.push(...body.contents);
    if (page >= body.pagination.totalPages) {
      return contents;
    }
  }
}

// 公開しているものに、本体だけある（下書きの）ものを足す
async function fetchContents(request: APIRequestContext, type: ContentType): Promise<Content[]> {
  const contents = await fetchPublishedContents(request, type);
  const bodySlugs = type === "GAME" ? GAME_SLUGS : TOOL_SLUGS;
  for (const slug of bodySlugs.filter((slug) => !contents.some((content) => content.slug === slug))) {
    const res = await request.get(`/api/v1/contents/${encodeURIComponent(slug)}`);
    expect(res.ok(), `本体（registry）の ${slug} が contents に登録されていない（${res.status()}）`).toBeTruthy();
    const content = (await res.json()) as Content;
    expect(content.type, `${slug} の本体と contents の種類が違う`).toBe(type);
    contents.push(content);
  }
  // 専用のページを持つゲーム（深淵の墓標など）は /play/<slug> で開かないので、ここでは確かめない（それぞれの E2E で確かめる）
  return contents.filter((content) => !(content.slug in DEDICATED_PAGES));
}

// 未ログインのときに返るのが正しいエラー（ログイン状態の確認）
function isExpectedErrorResponse(url: string, status: number) {
  const { pathname } = new URL(url);
  return status === 401 && (pathname === "/api/v1/me" || pathname === "/api/v1/auth/refresh");
}

// ページで起きたエラー（JavaScript の例外・console.error・失敗したリクエスト）を集める
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`例外: ${error.message}`));
  page.on("console", (message) => {
    // リクエストの失敗は下の response で、正しいエラーかどうかを見分けて集める
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(`console.error: ${message.text()}`);
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !isExpectedErrorResponse(response.url(), response.status())) {
      errors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });
  return errors;
}

// ゲームでよく使う操作を一通り行う（どのゲームでも、操作してエラーにならないことだけを確かめる）
async function playAround(page: Page, body: ReturnType<Page["getByTestId"]>) {
  const box = await body.boundingBox();
  if (box) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    // ドラッグで操作するゲーム向けに、少しなぞる
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3, { steps: 5 });
    await page.mouse.up();
  }
  for (const key of ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Space"]) {
    await page.keyboard.press(key);
  }
  // 操作の結果（アニメーション・次のフレーム）でエラーが出ないかを少し待って見る
  await page.waitForTimeout(500);
}

for (const type of ["GAME", "TOOL"] as const) {
  const label = type === "GAME" ? "ゲーム" : "ツール";

  test(`登録されているすべての${label}のプレイ画面が開け、操作してもエラーが出ない`, async ({ context, request }) => {
    const contents = await fetchContents(request, type);
    expect(contents.length, `${label}が1件も登録されていない`).toBeGreaterThan(0);
    // 1件あたり数秒かかるため、件数に合わせて時間の上限を延ばす
    test.setTimeout(30_000 + contents.length * 15_000);

    for (const content of contents) {
      await test.step(`${content.title}（${content.slug}）`, async () => {
        // コンテンツごとに新しい画面（タブ）で開き、前のコンテンツのエラーを持ち込まない
        const page = await context.newPage();
        const errors = collectErrors(page);
        try {
          await page.goto(`/play/${content.slug}`);

          await expect(page.getByRole("heading", { level: 1, name: content.title })).toBeVisible();
          // contents に登録されているのに、本体（_games / _tools の registry）がない
          await expect(page.getByText("このコンテンツは準備中です"), "本体が registry に登録されていない").toHaveCount(
            0,
          );

          const body = page.getByTestId(type === "GAME" ? "game-body" : "tool-body");
          await expect(body).toBeVisible();
          // 本体はクライアントで読み込まれるため、中身が描画されるまで待つ
          await expect(body.locator(":scope > *").first()).toBeVisible();

          if (type === "GAME") {
            await playAround(page, body);
          }

          expect.soft(errors, `${content.slug} でエラーが出た`).toEqual([]);
        } finally {
          await page.close();
        }
      });
    }
  });
}
