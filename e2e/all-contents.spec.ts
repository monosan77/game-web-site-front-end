import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// back-end に登録されている「すべての」ゲーム・ツールについて、プレイ画面が開けて、操作してもエラーが出ないことを確かめる。
// 新しいゲーム・ツールは、contents に登録するだけでこのテストの対象になる（テストを書き足す必要はない）。

type ContentType = "GAME" | "TOOL";
type Content = { slug: string; type: ContentType; title: string };

const PAGE_SIZE = 100;

async function fetchContents(request: APIRequestContext, type: ContentType): Promise<Content[]> {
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
