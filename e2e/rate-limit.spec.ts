import { expect, test, type APIRequestContext } from "@playwright/test";

// ログインの試行回数の制限のために、利用者の IP アドレスが正しく back-end に伝わることを確かめる（src/proxy.ts）。
// - 利用者が X-Client-IP を偽って送っても、back-end には届かない
// - CloudFront が付ける CloudFront-Viewer-Address の IP アドレスが、X-Client-IP として届く
// 開発用の back-end は回数を覚えたままのため、テストのたびに違う IP アドレス・メールアドレスを使う

const PASSWORD = "password123";
// 同じ IP アドレスからのログインの上限（back-end の application.yml の rate-limit.login-per-ip）
const LOGIN_LIMIT_PER_IP = 10;

function randomIp(): string {
  const n = () => Math.floor(Math.random() * 250) + 1;
  return `10.${n()}.${n()}.${n()}`;
}

// CSRF トークンを受け取り、状態を変えるリクエストに付ける
async function csrfHeaders(request: APIRequestContext): Promise<Record<string, string>> {
  await request.get("/api/v1/categories");
  const token = (await request.storageState()).cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value;
  expect(token, "CSRF トークンを受け取れない").toBeTruthy();
  return { "X-XSRF-TOKEN": token! };
}

async function registerUser(request: APIRequestContext): Promise<string> {
  const email = `rate-limit-${crypto.randomUUID()}@example.com`;
  const res = await request.post("/api/v1/auth/register", {
    headers: await csrfHeaders(request),
    data: { email, password: PASSWORD, nickname: "回数制限" },
  });
  expect(res.status()).toBe(201);
  return email;
}

async function login(request: APIRequestContext, email: string, headers: Record<string, string>) {
  return request.post("/api/v1/auth/login", {
    headers: { ...(await csrfHeaders(request)), ...headers },
    data: { email, password: PASSWORD },
  });
}

test("利用者が送った X-Client-IP は back-end に届かない（偽っても IP の制限を逃れたり、他人を締め出したりできない）", async ({
  request,
}) => {
  const email = await registerUser(request);
  const spoofedIp = randomIp();

  // 届いていれば、上限を超えた回で 429 になる
  for (let i = 0; i <= LOGIN_LIMIT_PER_IP; i++) {
    const res = await login(request, email, { "X-Client-IP": spoofedIp });
    expect(res.status(), `${i + 1}回目`).toBe(200);
  }
});

test("CloudFront が付ける CloudFront-Viewer-Address の IP アドレスで回数が数えられる", async ({ request }) => {
  const email = await registerUser(request);
  const viewerAddress = `${randomIp()}:46532`;

  for (let i = 0; i < LOGIN_LIMIT_PER_IP; i++) {
    const res = await login(request, email, { "CloudFront-Viewer-Address": viewerAddress });
    expect(res.status(), `${i + 1}回目`).toBe(200);
  }
  const res = await login(request, email, { "CloudFront-Viewer-Address": viewerAddress });
  expect(res.status()).toBe(429);
  expect((await res.json()).errorCode).toBe("TOO_MANY_REQUESTS");
});
