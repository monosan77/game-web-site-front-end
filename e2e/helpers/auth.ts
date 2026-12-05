import { expect, type APIRequestContext } from "@playwright/test";

// ログインが必要な E2E の共通部品。
// page.request はブラウザ（page）と Cookie を共有するため、ここで登録・ログインしてから画面を開けばログインした状態になる

export const PASSWORD = "password123";

// CSRF トークンを受け取り、状態を変えるリクエストに付けるヘッダーを返す
export async function csrfHeaders(request: APIRequestContext): Promise<Record<string, string>> {
  await request.get("/api/v1/categories");
  const token = (await request.storageState()).cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value;
  expect(token, "CSRF トークンを受け取れない").toBeTruthy();
  return { "X-XSRF-TOKEN": token! };
}

export async function login(request: APIRequestContext, email: string, headers: Record<string, string> = {}) {
  return request.post("/api/v1/auth/login", {
    headers: { ...(await csrfHeaders(request)), ...headers },
    data: { email, password: PASSWORD },
  });
}

// 新しいユーザーを登録する。開発用の DB にはテストのたびにユーザーが増えるため、メールアドレス・ニックネームは毎回変える
export async function registerUser(request: APIRequestContext, prefix: string) {
  const email = `${prefix}-${crypto.randomUUID()}@example.com`;
  // ニックネームは 50 文字まで
  const nickname = `${prefix}${Math.floor(Math.random() * 100000)}`;
  const res = await request.post("/api/v1/auth/register", {
    headers: await csrfHeaders(request),
    data: { email, password: PASSWORD, nickname },
  });
  expect(res.status(), "登録できない").toBe(201);
  return { email, nickname };
}

// 新しいユーザーを登録して、ログインした状態にする
export async function registerAndLogin(request: APIRequestContext, prefix: string) {
  const user = await registerUser(request, prefix);
  expect((await login(request, user.email)).status(), "ログインできない").toBe(200);
  return user;
}
