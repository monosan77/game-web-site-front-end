import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// プロフィールの画面の、ログアウトと退会。
// ブラウザと同じ Cookie を使う page.request で登録・ログインしてから、画面を操作する

const PASSWORD = "password123";

async function csrfHeaders(request: APIRequestContext): Promise<Record<string, string>> {
  await request.get("/api/v1/categories");
  const token = (await request.storageState()).cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value;
  expect(token, "CSRF トークンを受け取れない").toBeTruthy();
  return { "X-XSRF-TOKEN": token! };
}

async function login(request: APIRequestContext, email: string) {
  return request.post("/api/v1/auth/login", {
    headers: await csrfHeaders(request),
    data: { email, password: PASSWORD },
  });
}

// 登録してログインし、プロフィールの画面を開く
async function openProfileAsNewUser(page: Page, prefix: string) {
  const email = `${prefix}-${crypto.randomUUID()}@example.com`;
  const nickname = `${prefix}${Math.floor(Math.random() * 10000)}`;
  const register = await page.request.post("/api/v1/auth/register", {
    headers: await csrfHeaders(page.request),
    data: { email, password: PASSWORD, nickname },
  });
  expect(register.status()).toBe(201);
  expect((await login(page.request, email)).status()).toBe(200);

  await page.goto("/profile");
  await expect(page.getByText(nickname).first()).toBeVisible();
  return email;
}

test("ログアウトすると、ホームに移ってログインしていない状態になる", async ({ page }) => {
  await openProfileAsNewUser(page, "logout");

  await page.getByRole("button", { name: "ログアウト" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("banner").getByRole("button", { name: "ログイン" })).toBeVisible();
  expect((await page.request.get("/api/v1/me")).status()).toBe(401);
});

test("退会すると、ホームに移ってログインしていない状態になり、同じアカウントではログインできなくなる", async ({
  page,
}) => {
  const email = await openProfileAsNewUser(page, "delete");

  // 「やめる」では何も消えない
  await page.getByRole("button", { name: "退会する" }).click();
  const dialog = page.getByRole("dialog", { name: "退会しますか？" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "やめる" }).click();
  await expect(dialog).toBeHidden();
  expect((await page.request.get("/api/v1/me")).status()).toBe(200);

  // 「退会する」で削除される
  await page.getByRole("button", { name: "退会する" }).click();
  await dialog.getByRole("button", { name: "退会する" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("banner").getByRole("button", { name: "ログイン" })).toBeVisible();
  expect((await page.request.get("/api/v1/me")).status()).toBe(401);
  expect((await login(page.request, email)).status()).toBe(401);
});
